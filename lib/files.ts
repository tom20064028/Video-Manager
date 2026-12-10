import { execFile } from 'node:child_process';
import { realpath, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

export const run = promisify(execFile);
const configuredRoot = process.env.LIBRARY_ROOT;
export const libraryRoot = path.resolve(configuredRoot?.replace(/^~(?=[/\\])/, homedir()) || 'sample-library');
export const dataDir = path.resolve('.data');
export const thumbsDir = path.join(dataDir, 'thumbs');

export function thumbPath(id: string, index: number) {
  return path.join(thumbsDir, id + '_' + index + '.jpg');
}

export async function libraryFile(relativePath: string) {
  try {
    const [root, file] = await Promise.all([realpath(libraryRoot), realpath(path.join(libraryRoot, relativePath))]);
    const relative = path.relative(root, file);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return null;
    const info = await stat(file);
    return info.isFile() ? { file, info } : null;
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes((error as NodeJS.ErrnoException).code ?? '')) return null;
    throw error;
  }
}
