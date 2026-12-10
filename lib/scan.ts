import { createHash, randomUUID } from 'node:crypto';
import { access, mkdir, mkdtemp, open, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { saveScan, scanIndex, type ScanVideo } from './db';
import { libraryRoot, run, thumbPath, thumbsDir } from './files';
import type { Stream } from './model';
import { subtitleInfo } from './subtitles';

const samples = [0.1, 0.5, 0.9];

async function* videoFiles(directory = ''): AsyncGenerator<{ relativePath: string; sidecars: string[] }> {
  const entries = await readdir(path.join(libraryRoot, directory), { withFileTypes: true });
  const subtitles = new Map<string, string[]>();
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(srt|ass|vtt)$/i.test(entry.name)) continue;
    const stem = path.parse(entry.name).name.toLowerCase();
    const files = subtitles.get(stem) ?? [];
    files.push(entry.name);
    subtitles.set(stem, files);
  }
  for (const entry of entries) {
    const relativePath = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* videoFiles(relativePath);
    if (entry.isFile() && /\.mp4$/i.test(entry.name)) {
      const stem = path.parse(entry.name).name.toLowerCase();
      const hash = (sameVideo && old.fileHash) || await fileHash(file, info.size);
      if (!haveThumbs) await thumbnails(file, id, duration);
      changed.push({
        id, relativePath: normalized, filename, folder: normalized.includes('/') ? normalized.split('/')[0] : '',
        size: info.size, modified: info.mtimeMs, duration, width: video.width ?? null, height: video.height ?? null,
        videoCodec: video.codec_name ?? null, audioCodec: audio?.codec_name ?? null,
        ...subtitleInfo(filename, streams, sidecars), evidence: { streams, sidecars }, fileHash: hash,
      });
      if (old) updated++;
      else added++;
    } catch (error) {
      errors.push({ relativePath: normalized, error: error instanceof Error ? error.message : String(error) });
    }
  }
  const removed = [...previous.values()].filter((video) => !seen.has(video.relativePath)).map((video) => video.id);
  saveScan(changed, removed);
  for (const id of removed) {
    await Promise.all(samples.map((_, index) => rm(thumbPath(id, index), { force: true })));
  }
  return { scanned: seen.size, added, updated, removed: removed.length, errors };
}

const state = globalThis as typeof globalThis & { videoManagerScan?: ReturnType<typeof scan> };
export function scanLibrary() {
  return state.videoManagerScan ??= scan().finally(() => { delete state.videoManagerScan; });
}

export function scanInProgress() {
  return Boolean(state.videoManagerScan);
}
