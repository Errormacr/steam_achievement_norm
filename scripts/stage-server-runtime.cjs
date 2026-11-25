const { execFile } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const root = path.resolve(__dirname, '..');
const server = path.join(root, 'server');
const resources = path.join(root, '.cache', 'desktop-runtime');
const runtimeDirectory = path.join(resources, 'server-runtime');

async function readManifest(directory) {
  try {
    return JSON.parse(await fs.readFile(path.join(directory, 'package.json'), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

async function copyProductionDependencies() {
  const copied = new Set();

  async function copyDependencies(directory, manifest) {
    const required = new Set(Object.keys(manifest.dependencies ?? {}));
    const optional = new Set([...Object.keys(manifest.optionalDependencies ?? {}), ...Object.keys(manifest.peerDependencies ?? {})]);

    for (const name of new Set([...required, ...optional])) {
      let parent = directory;
      let source;
      let dependency;
      while (parent === server || parent.startsWith(server + path.sep)) {
        source = path.join(parent, 'node_modules', name);
        dependency = await readManifest(source);
        if (dependency) break;
        parent = path.dirname(parent);
      }

      if (!dependency) {
        if (required.has(name) && !optional.has(name)) throw new Error(`Missing server dependency ${name} from ${directory}`);
        continue;
      }
      if (copied.has(source)) continue;
      copied.add(source);

      await fs.cp(source, path.join(runtimeDirectory, path.relative(server, source)), {
        recursive: true,
        dereference: true,
        filter: file => path.basename(file) !== 'node_modules',
      });
      await copyDependencies(source, dependency);
    }
  }

  await copyDependencies(server, await readManifest(server));
  await fs.cp(path.join(server, 'node_modules', '.prisma', 'client'), path.join(runtimeDirectory, 'node_modules', '.prisma', 'client'), { recursive: true });
}

async function stageNodeLicense() {
  const version = process.versions.node;
  const cached = path.join(resources, `node-${version}-LICENSE.txt`);
  if (process.env.NODE_RUNTIME_LICENSE) {
    await fs.copyFile(process.env.NODE_RUNTIME_LICENSE, cached);
  } else {
    try {
      await fs.access(cached);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const response = await fetch(`https://raw.githubusercontent.com/nodejs/node/v${version}/LICENSE`, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error(`Could not download Node.js v${version} license: ${response.status}`);
      await fs.writeFile(cached, await response.text());
    }
  }
  await fs.copyFile(cached, path.join(runtimeDirectory, 'NODE-LICENSE.txt'));
}

async function stageServerRuntime(platform, arch) {
  if (platform !== process.platform || arch !== process.arch) {
    throw new Error('Package on the target platform and architecture to bundle a matching Node.js runtime and SQLite binary');
  }

  await run(process.execPath, [path.join(server, 'node_modules', 'prisma', 'build', 'index.js'), 'generate'], { cwd: server });
  await run(process.execPath, [path.join(server, 'node_modules', '@nestjs', 'cli', 'bin', 'nest.js'), 'build'], { cwd: server });

  await fs.mkdir(resources, { recursive: true });
  // The generated staging path is disposable. Resolve its parent before clearing it.
  const resolvedRoot = await fs.realpath(root);
  const resolvedResources = await fs.realpath(resources);
  if (!resolvedResources.startsWith(resolvedRoot + path.sep)) throw new Error('Server staging directory is outside the project');
  try {
    const resolvedRuntime = await fs.realpath(runtimeDirectory);
    if (path.dirname(resolvedRuntime) !== resolvedResources || path.basename(resolvedRuntime) !== 'server-runtime') {
      throw new Error('Server staging directory has an unexpected location');
    }
    await fs.rm(resolvedRuntime, { recursive: true, force: true });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await fs.mkdir(runtimeDirectory);

  const runtimeNode = path.join(runtimeDirectory, platform === 'win32' ? 'node.exe' : 'node');
  await fs.copyFile(process.execPath, runtimeNode);
  if (platform !== 'win32') await fs.chmod(runtimeNode, 0o755);
  await stageNodeLicense();
  await fs.cp(path.join(server, 'dist'), path.join(runtimeDirectory, 'dist'), { recursive: true });
  await fs.cp(path.join(server, 'prisma'), path.join(runtimeDirectory, 'prisma'), {
    recursive: true,
    filter: file => !/\.db(?:-(?:journal|shm|wal))?$/.test(file),
  });
  await fs.copyFile(path.join(server, 'prisma.config.ts'), path.join(runtimeDirectory, 'prisma.config.ts'));
  await copyProductionDependencies();

  await run(runtimeNode, ['-e', "const Database = require('better-sqlite3'); new Database(':memory:').close(); require('@prisma/client');"], { cwd: runtimeDirectory });
}

module.exports = { runtimeDirectory, stageServerRuntime };
