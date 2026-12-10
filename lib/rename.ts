import { linkSync, lstatSync, readdirSync, realpathSync, renameSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { db, getVideo } from './db';
import { libraryFile, libraryRoot } from './files';
import { scanInProgress } from './scan';
import { subtitleInfo } from './subtitles';

export function validFilename(value: unknown): value is string {
  return typeof value === 'string' && /\.mp4$/i.test(value) && Boolean(value.slice(0, -4).trim())
    && value === value.trim() && !/[<>:"/\\|?*\x00-\x1f]/.test(value)
    && !/^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(value);
}

class RenameError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

function moveFile(from: string, to: string) {
  try {
    lstatSync(to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    try {
      // A hard link reserves the target without replacing an existing file.
      linkSync(from, to);
    } catch (linkError) {
      const code = (linkError as NodeJS.ErrnoException).code;
      if (code === 'EEXIST') throw new RenameError('A file already uses the new name', 409);
      if (!['EPERM', 'ENOSYS', 'ENOTSUP', 'EOPNOTSUPP'].includes(code ?? '')) throw linkError;
      // Some removable drives do not support hard links.
      if (lstatSync(to, { throwIfNoEntry: false })) throw new RenameError('A file already uses the new name', 409);
      renameSync(from, to);
      return;
    }
    try {
      unlinkSync(from);
    } catch (error) {
      unlinkSync(to);
      throw error;
    }
    return;
  }
  const names = readdirSync(path.dirname(from));
  const caseOnly = !names.includes(path.basename(to)) && path.basename(from).toLowerCase() === path.basename(to).toLowerCase()
    && realpathSync(from) === realpathSync(to);
  if (!caseOnly) throw new RenameError('A file already uses the new name', 409);
  renameSync(from, to);
}

export async function renameVideo(id: string, filename: string) {
  const video = getVideo(id);
  if (!video) return { error: 'Video not found', status: 404 } as const;
  if (video.filename === filename) return { video };
  const source = await libraryFile(video.relativePath);
  if (!source) return { error: 'Video file not found', status: 404 } as const;
  if (scanInProgress()) return { error: 'Wait for the library scan to finish before renaming', status: 409 } as const;
  const database = db();
  const directory = path.dirname(source.file);
  const originalPath = path.join(libraryRoot, video.relativePath);
  if (lstatSync(originalPath, { throwIfNoEntry: false })?.isSymbolicLink()) {
    return { error: 'Cannot rename a symbolic link', status: 409 } as const;
  }
  const relativePath = path.posix.join(path.posix.dirname(video.relativePath), filename);
  const moved: { from: string; to: string }[] = [];
  const move = (oldName: string, newName: string) => {
    if (oldName === newName) return;
    const from = path.join(directory, oldName);
    const to = path.join(directory, newName);
    moveFile(from, to);
    moved.push({ from, to });
  };

  database.exec('BEGIN IMMEDIATE');
  try {
    const current = getVideo(id);
    if (current?.relativePath !== video.relativePath) throw new RenameError('The video was renamed during this request', 409);
    if (database.prepare('SELECT 1 FROM videos WHERE root = ? AND relativePath = ? AND id != ?')
      .get(libraryRoot, relativePath, id)) throw new RenameError('A video already uses the new name', 409);

    move(video.filename, filename);
    const oldStem = path.parse(video.filename).name;
    const newStem = path.parse(filename).name;
    const sidecars: string[] = [];
    for (const oldName of video.evidence.sidecars) {
      const existing = lstatSync(path.join(directory, oldName), { throwIfNoEntry: false });
      if (!existing?.isFile()) continue;
      const newName = newStem + oldName.slice(oldStem.length);
      move(oldName, newName);
      sidecars.push(newName);
    }
    // A pre-existing subtitle may match the new stem even when none matched the old one.
    for (const file of readdirSync(directory, { withFileTypes: true })) {
      if (!file.isFile() || !/\.(srt|ass|vtt)$/i.test(file.name)) continue;
      if (path.parse(file.name).name.toLowerCase() === newStem.toLowerCase() ||
          file.name.toLowerCase() === newStem.toLowerCase() + '_zh-tw.srt') sidecars.push(file.name);
    }
    const uniqueSidecars = [...new Set(sidecars)].sort();
    const info = subtitleInfo(filename, video.evidence.streams, uniqueSidecars);
    database.prepare(`UPDATE videos SET relativePath = ?, filename = ?, detectedStatus = ?, evidence = ?, sidecar = ?
      WHERE root = ? AND id = ?`).run(relativePath, filename, info.detectedStatus,
      JSON.stringify({ ...video.evidence, sidecars: uniqueSidecars }), info.sidecar, libraryRoot, id);
    const renamed = getVideo(id);
    if (!renamed) throw new Error('Video row disappeared during rename');
    database.exec('COMMIT');
    return { video: renamed };
  } catch (error) {
    try {
      for (const { from, to } of moved.reverse()) moveFile(to, from);
    } finally {
      database.exec('ROLLBACK');
    }
    if (error instanceof RenameError) return { error: error.message, status: error.status };
    throw error;
  }
}
