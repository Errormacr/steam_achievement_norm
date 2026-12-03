import { app, BrowserWindow, dialog, shell } from 'electron';
import squirrelStartup from 'electron-squirrel-startup';
import type { IpcMainInvokeEvent } from 'electron';
import path from 'node:path';
import { execFile, spawn, ChildProcess } from 'node:child_process';
import { open, readFile, rename, writeFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { promisify } from 'node:util';
import { attachLocalApiSession, localApiSessionEnvironment } from './localApiSession';
import { SAN_SCREENSHOT_CHANNELS } from './sanScreenshotContract';
import { SanScreenshotScanner } from './sanScreenshotScanner';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
const shouldStart = !squirrelStartup && app.requestSingleInstanceLock();

let nestAppProcess: ChildProcess | null = null;
let stopping = false;
const run = promisify(execFile);
const LOGGER_PREFIX = '[electron-main]';

const logger = {
  info: (message: string) => {
    if (!app.isPackaged) {
      console.info(`${LOGGER_PREFIX} ${message}`);
    }
  },
  error: (message: string, error?: unknown) => {
    if (error) {
      console.error(`${LOGGER_PREFIX} ${message}`, error);
      return;
    }
    console.error(`${LOGGER_PREFIX} ${message}`);
  }
};

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  });
  attachLocalApiSession(mainWindow);
  const screenshots = new SanScreenshotScanner();
  const automaticScreenshots = new SanScreenshotScanner();
  const folderPreference = path.join(app.getPath('userData'), 'san-screenshot-folder.json');
  const restoreFolder = readFile(folderPreference, 'utf8')
    .then(contents => screenshots.setFolder(JSON.parse(contents)))
    .catch((): null => null);
  const { ipc } = mainWindow.webContents;
  const verifyFrame = (event: IpcMainInvokeEvent) => {
    if (event.senderFrame !== mainWindow.webContents.mainFrame) throw new Error('Invalid screenshot request');
  };
  ipc.handle(SAN_SCREENSHOT_CHANNELS.getFolder, async event => {
    verifyFrame(event);
    await restoreFolder;
    return screenshots.getFolder();
  });
  ipc.handle(SAN_SCREENSHOT_CHANNELS.chooseFolder, async event => {
    verifyFrame(event);
    await restoreFolder;
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      defaultPath: screenshots.getFolder() ?? app.getPath('pictures'),
    });
    if (canceled || !filePaths[0]) return null;
    const folder = await screenshots.setFolder(filePaths[0]);
    await writeFile(`${folderPreference}.tmp`, JSON.stringify(folder), 'utf8');
    await rename(`${folderPreference}.tmp`, folderPreference);
    return folder;
  });
  ipc.handle(SAN_SCREENSHOT_CHANNELS.scan, async (event, since?: number) => {
    verifyFrame(event);
    await restoreFolder;
    if (since === undefined) return screenshots.scan();
    if (!Number.isFinite(since) || since <= 0) throw new Error('Invalid screenshot cutoff');
    const folder = screenshots.getFolder();
    if (!folder) return { candidates: [], truncated: false };
    if (automaticScreenshots.getFolder() !== folder) await automaticScreenshots.setFolder(folder);
    return automaticScreenshots.scan(since);
  });
  ipc.handle(SAN_SCREENSHOT_CHANNELS.read, (event, id: unknown, automatic: unknown) => {
    verifyFrame(event);
    if (typeof id !== 'string') throw new Error('Invalid screenshot ID');
    if (automatic === true && automaticScreenshots.getFolder() !== screenshots.getFolder()) {
      throw new Error('Screenshot folder changed');
    }
    return (automatic === true ? automaticScreenshots : screenshots).read(id);
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url).catch(error => logger.error('Could not open guide link', error));
    }
    return { action: 'deny' };
  });

  // Load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }
};

async function startApi () {
  const cwd = app.isPackaged
    ? path.join(process.resourcesPath, 'server-runtime')
    : path.join(app.getAppPath(), 'server');
  const nodeName = process.platform === 'win32' ? 'node.exe' : 'node';
  const node = app.isPackaged ? path.join(cwd, nodeName) : nodeName;
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    ...localApiSessionEnvironment(MAIN_WINDOW_VITE_DEV_SERVER_URL),
  };

  if (app.isPackaged) {
    const database = path.join(app.getPath('userData'), 'tracker.db');
    // Prisma's SQLite migration engine expects an existing file on Windows.
    const handle = await open(database, 'a');
    await handle.close();
    env.DATABASE_URL = `file:${database.replaceAll('\\', '/')}`;
    env.NODE_ENV = 'production';
    await run(node, [path.join(cwd, 'node_modules', 'prisma', 'build', 'index.js'), 'migrate', 'deploy'], {
      cwd, env, windowsHide: true, timeout: 60_000,
    });
  }

  const child = spawn(node, [path.join(cwd, 'dist', 'src', 'main.js')], {
    cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  nestAppProcess = child;
  child.stderr.on('data', data => logger.error(`NestJS: ${String(data)}`));
  child.on('error', error => logger.error('Local API process error', error));
  child.once('close', () => { if (nestAppProcess === child) nestAppProcess = null; });

  let readyTimer: ReturnType<typeof setTimeout>;
  try {
    await new Promise<void>((resolve, reject) => {
      readyTimer = setTimeout(() => reject(new Error('Local API did not start in time')), 15_000);
      child.once('error', reject);
      child.once('exit', code => reject(new Error(`Local API exited before startup (code ${code})`)));
      createInterface({ input: child.stdout }).on('line', line => {
        logger.info(`NestJS: ${line}`);
        if (line.includes('Application is running on:')) resolve();
      });
    });
  } finally {
    clearTimeout(readyTimer);
  }
}

if (!shouldStart) {
  app.quit();
} else {
  app.whenReady().then(async () => {
    await startApi();
    createWindow();
  }).catch(error => {
    logger.error('Could not start the local API', error);
    dialog.showErrorBox('Could not start the local API', error instanceof Error ? error.message : String(error));
    app.quit();
  });

  app.on('second-instance', () => BrowserWindow.getAllWindows()[0]?.focus());
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
  app.on('activate', () => {
    if (nestAppProcess && BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  app.on('before-quit', event => {
    const child = nestAppProcess;
    if (!child) return;
    event.preventDefault();
    if (stopping) return;
    stopping = true;

    const killFallback = setTimeout(() => child.kill(), 4000);
    child.once('close', () => {
      clearTimeout(killFallback);
      app.quit();
    });
    if (child.connected) child.send('shutdown', error => { if (error) child.kill(); });
    else child.kill();
  });
}
