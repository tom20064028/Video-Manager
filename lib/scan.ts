import { createHash, randomUUID } from 'node:crypto';
import type { Dirent } from 'node:fs';
import { access, mkdir, mkdtemp, open, opendir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { saveScan, scanIndex, type ScanVideo } from './db';
import { libraryRoot, run, thumbPath, thumbsDir } from './files';
import type { Stream } from './model';
import { subtitleInfo } from './subtitles';

const samples = [0.1, 0.5, 0.9];

// Read a folder entry by entry: on drives where listing fails part-way
// (e.g. WSL/DrvFS returning EIO on one bad entry), keep the entries read
// so far and report the failure instead of aborting the whole scan.
// The library root itself still throws: an unreadable root must fail loudly
// so a half-empty scan never wipes the database as "removed".
async function readEntries(directory: string): Promise<{ entries: Dirent[]; error?: string }> {
  const entries: Dirent[] = [];
  let dir: Awaited<ReturnType<typeof opendir>> | undefined;
  try {
    dir = await opendir(path.join(libraryRoot, directory));
    for (;;) {
      let entry: Dirent | null;
      try {
        entry = await dir.read();
      } catch (error) {
        return { entries, error: error instanceof Error ? error.message : String(error) };
      }
      if (entry === null) break;
      entries.push(entry);
    }
    return { entries };
  } catch (error) {
    if (directory === '') throw error;
    return { entries, error: error instanceof Error ? error.message : String(error) };
  } finally {
    await dir?.close().catch(() => undefined);
  }
}

async function* videoFiles(directory = '', errors: { relativePath: string; error: string }[] = []): AsyncGenerator<{ relativePath: string; sidecars: string[] }> {
  const { entries, error } = await readEntries(directory);
  if (error) errors.push({ relativePath: directory || '/', error: `Could not fully read folder: ${error}` });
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
    if (entry.isDirectory()) yield* videoFiles(relativePath, errors);
    if (entry.isFile() && /\.mp4$/i.test(entry.name)) {
      const stem = path.parse(entry.name).name.toLowerCase();
      const exact = subtitles.get(stem) ?? [];
      const named = (subtitles.get(stem + '_zh-tw') ?? []).filter((file) => /\.srt$/i.test(file));
      const sidecars = [...exact, ...named].sort();
      yield { relativePath, sidecars };
    }
  }
}

async function thumbnails(file: string, id: string, duration: number) {
  const staging = await mkdtemp(path.join(thumbsDir, 'scan-'));
  try {
    for (const [index, fraction] of samples.entries()) {
      const target = path.join(staging, index + '.jpg');
      const args = ['-v', 'error', '-y', '-ss', String(duration * fraction), '-i', file,
        '-map', '0:V:0', '-frames:v', '1', '-vf', 'scale=320:-2', '-threads', '1', '-update', '1', target];
      await run('ffmpeg', args, { timeout: 120_000, windowsHide: true });
      try {
        await access(target);
      } catch {
        // A short clip may have no frame at the requested timestamp.
        args[4] = '0';
        await run('ffmpeg', args, { timeout: 120_000, windowsHide: true });
        await access(target);
      }
    }
    for (const index of samples.keys()) await rename(path.join(staging, index + '.jpg'), thumbPath(id, index));
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

async function thumbsExist(id: string) {
  try {
    await Promise.all(samples.map((_, index) => access(thumbPath(id, index))));
    return true;
  } catch {
    return false;
  }
}

async function fileHash(file: string, size: number) {
  const handle = await open(file, 'r');
  try {
    const buffer = Buffer.alloc(Math.min(size, 1024 * 1024));
    let offset = 0;
    while (offset < buffer.length) {
      const { bytesRead } = await handle.read(buffer, offset, buffer.length - offset, offset);
      if (bytesRead === 0) throw new Error('File changed while hashing');
      offset += bytesRead;
    }
    return createHash('sha256').update(String(size)).update(':').update(buffer).digest('hex');
  } finally {
    await handle.close();
  }
}

async function scan() {
  await Promise.all(['ffprobe', 'ffmpeg'].map((program) => run(program, ['-version'], { timeout: 10_000 })));
  await mkdir(thumbsDir, { recursive: true });
  const previous = scanIndex();
  const files: { relativePath: string; sidecars: string[] }[] = [];
  const errors: { relativePath: string; error: string }[] = [];
  for await (const file of videoFiles('', errors)) files.push(file);
  const progress: ScanProgress = { phase: 'scanning', processed: 0, total: files.length };
  state.scanProgress = progress;
  const seen = new Set<string>();
  const changed: ScanVideo[] = [];
  const addedFiles: string[] = [];
  const changedFiles: string[] = [];
  let updated = 0;
  for (const { relativePath, sidecars } of files) {
    const normalized = relativePath.split(path.sep).join('/');
    const file = path.join(libraryRoot, relativePath);
    const old = previous.get(normalized);
    const id = old?.id ?? randomUUID();
    seen.add(normalized);
    try {
      const info = await stat(file);
      const sameVideo = old && old.size === info.size && old.modified === info.mtimeMs;
      const haveThumbs = sameVideo && await thumbsExist(id);
      if (haveThumbs && old.fileHash && old.firstSeen !== null && JSON.stringify(old.evidence.sidecars) === JSON.stringify(sidecars)) continue;

      const probe = sameVideo ? { streams: old.evidence.streams, format: { duration: old.duration } }
        : JSON.parse((await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file],
          { timeout: 60_000, windowsHide: true })).stdout) as { streams?: Stream[]; format?: { duration?: string } };
      const streams = probe.streams ?? [];
      const seconds = Number(probe.format?.duration);
      const duration = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
      const video = streams.find((stream) => stream.codec_type === 'video' && !stream.disposition?.attached_pic);
      if (!video) throw new Error('No playable video stream');
      const audio = streams.find((stream) => stream.codec_type === 'audio');
      const filename = path.basename(relativePath);
      const hash = (sameVideo && old.fileHash) || await fileHash(file, info.size);
      if (!haveThumbs) await thumbnails(file, id, duration);
      changed.push({
        id, relativePath: normalized, filename, folder: normalized.includes('/') ? normalized.split('/')[0] : '',
        size: info.size, modified: info.mtimeMs, duration, width: video.width ?? null, height: video.height ?? null,
        videoCodec: video.codec_name ?? null, audioCodec: audio?.codec_name ?? null,
        ...subtitleInfo(filename, streams, sidecars), evidence: { streams, sidecars }, fileHash: hash,
      });
      if (old) {
        updated++;
        if (!sameVideo || JSON.stringify(old.evidence.sidecars) !== JSON.stringify(sidecars)) changedFiles.push(normalized);
      } else addedFiles.push(normalized);
    } catch (error) {
      errors.push({ relativePath: normalized, error: error instanceof Error ? error.message : String(error) });
    } finally {
      progress.processed++;
    }
  }
  const removedVideos = [...previous.values()].filter((video) => !seen.has(video.relativePath));
  const removed = removedVideos.map((video) => video.id);
  saveScan(changed, removed);
  for (const id of removed) {
    await Promise.all(samples.map((_, index) => rm(thumbPath(id, index), { force: true })));
  }
  return {
    scanned: seen.size, added: addedFiles.length, updated, removed: removed.length, errors,
    report: {
      added: addedFiles.sort(),
      changed: changedFiles.sort(),
      removed: removedVideos.map((video) => video.relativePath).sort(),
    },
  };
}

type ScanProgress = { phase: 'discovering' | 'scanning'; processed: number; total: number | null };
const state = globalThis as typeof globalThis & {
  videoManagerScan?: ReturnType<typeof scan>;
  scanProgress?: ScanProgress;
};

export function getScanProgress() {
  return state.scanProgress ?? { phase: 'idle', processed: 0, total: null };
}

export function scanLibrary() {
  if (state.videoManagerScan) return state.videoManagerScan;
  state.scanProgress = { phase: 'discovering', processed: 0, total: null };
  state.videoManagerScan = scan().finally(() => {
    delete state.videoManagerScan;
    delete state.scanProgress;
  });
  return state.videoManagerScan;
}

export function scanInProgress() {
  return Boolean(state.videoManagerScan);
}
