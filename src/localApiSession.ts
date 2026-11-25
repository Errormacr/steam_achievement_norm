import { randomBytes } from 'node:crypto';
import type { BrowserWindow } from 'electron';
import { LOCAL_API_SESSION_CHANNEL, LocalApiSession } from './localApiContract';

const token = randomBytes(32).toString('hex');

export function localApiSessionEnvironment(rendererUrl?: string, port = 8888) {
  return {
    PORT: String(port),
    API_PREFIX: 'api',
    STEAM_TRACKER_SESSION_TOKEN: token,
    STEAM_TRACKER_RENDERER_ORIGIN: rendererUrl ? new URL(rendererUrl).origin : 'null',
  };
}

export function attachLocalApiSession(window: BrowserWindow, port = 8888) {
  const session: LocalApiSession = { baseUrl: `http://127.0.0.1:${port}`, token };
  const webContents = window.webContents;

  // This window is loaded by the main process. Renderer-initiated navigation
  // must not load another document with the privileged preload bridge.
  webContents.on('will-navigate', event => event.preventDefault());
  webContents.on('will-redirect', event => event.preventDefault());
  webContents.ipc.on(LOCAL_API_SESSION_CHANNEL, event => {
    event.returnValue = event.senderFrame === webContents.mainFrame ? session : null;
  });
}
