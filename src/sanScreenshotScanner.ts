import { randomUUID } from 'node:crypto';
import { lstat, open, opendir, realpath } from 'node:fs/promises';
import path from 'node:path';
import type { SanScreenshotCandidate, SanScreenshotScan } from './sanScreenshotContract';

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_CANDIDATES = 1_000;
const MAX_ENTRIES = 10_000;
const PNG_HEADER = Buffer.from('89504e470d0a1a0a', 'hex');

interface CandidateFile {
  path: string;
  size: number;
  modifiedAt: number;
}

function isCandidate (fileName: string) {
  if (!/\.(png|jpe?g)$/i.test(fileName)) return false;
  const stem = path.parse(fileName).name;
  return !/ - (?:Notification|100%)(?:_\d+)?$/i.test(stem);
}

function isGameFolder (name: string) {
  return !/^Steam Achievement Notifier(?: \(V[^)]*\))?$/i.test(name);
}

export class SanScreenshotScanner {
  private folder: string | null = null;
  private files = new Map<string, CandidateFile>();
  private revision = 0;

  getFolder () {
    return this.folder;
  }

  async setFolder (folder: string) {
    const canonical = await realpath(folder);
    if (!(await lstat(canonical)).isDirectory()) throw new Error('Invalid screenshot folder');
    this.folder = canonical;
    this.files.clear();
    this.revision++;
    return canonical;
  }

  async scan (since = 0): Promise<SanScreenshotScan> {
    const folder = this.folder;
    if (!folder) return { candidates: [], truncated: false };
    const revision = ++this.revision;
    this.files.clear();
    const files = new Map<string, CandidateFile>();
    const candidates: SanScreenshotCandidate[] = [];
    let visited = 0;
    let truncated = false;
    if (await realpath(folder) !== folder) throw new Error('Screenshot folder changed');

    const addCandidate = async (gameName: string, gamePath: string, fileName: string) => {
      if (!isCandidate(fileName)) return;
      const filePath = path.join(gamePath, fileName);
      const stat = await lstat(filePath).catch((): null => null);
      if (!stat?.isFile() || stat.size <= 0 || stat.size > MAX_FILE_SIZE || stat.mtimeMs < since) return;
      if (candidates.length >= MAX_CANDIDATES) { truncated = true; return; }
      const id = randomUUID();
      files.set(id, { path: filePath, size: stat.size, modifiedAt: stat.mtimeMs });
      candidates.push({ id, gameName, fileName, modifiedAt: stat.mtimeMs });
    };

    const folderName = path.basename(folder);
    outer: for await (const game of await opendir(folder)) {
      if (++visited > MAX_ENTRIES) { truncated = true; break; }
      if (game.isFile() && isGameFolder(folderName)) {
        await addCandidate(folderName, folder, game.name);
        if (truncated) break;
      }
      if (!game.isDirectory() || !isGameFolder(game.name)) continue;
      const gamePath = path.join(folder, game.name);
      try {
        if (await realpath(gamePath) !== gamePath) continue;
        for await (const file of await opendir(gamePath)) {
          if (++visited > MAX_ENTRIES) { truncated = true; break outer; }
          if (!file.isFile()) continue;
          await addCandidate(game.name, gamePath, file.name);
          if (truncated) break outer;
        }
      } catch {
        // SAN may move or replace a game folder while a scan is in progress.
      }
    }

    if (revision !== this.revision) throw new Error('Screenshot scan was superseded');
    this.files = files;
    candidates.sort((a, b) => b.modifiedAt - a.modifiedAt || a.gameName.localeCompare(b.gameName) || a.fileName.localeCompare(b.fileName));
    return { candidates, truncated };
  }

  async read (id: string) {
    const entry = this.files.get(id);
    const revision = this.revision;
    if (!entry || await realpath(entry.path) !== entry.path) throw new Error('Screenshot is no longer available');
    const handle = await open(entry.path, 'r');
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size !== entry.size || stat.mtimeMs !== entry.modifiedAt) {
        throw new Error('Screenshot changed after scanning');
      }
      const buffer = Buffer.alloc(entry.size);
      let offset = 0;
      while (offset < buffer.length) {
        const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset);
        if (bytesRead === 0) throw new Error('Screenshot changed after scanning');
        offset += bytesRead;
      }
      const afterRead = await handle.stat();
      if (revision !== this.revision || afterRead.size !== stat.size || afterRead.mtimeMs !== stat.mtimeMs
        || await realpath(entry.path) !== entry.path) throw new Error('Screenshot changed after scanning');
      const png = buffer.subarray(0, PNG_HEADER.length).equals(PNG_HEADER);
      const jpeg = buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255;
      if (!png && !jpeg) throw new Error('Unsupported screenshot format');
      return `data:${png ? 'image/png' : 'image/jpeg'};base64,${buffer.toString('base64')}`;
    } finally {
      await handle.close();
    }
  }
}
