import { createHash } from 'node:crypto';
import { access, mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { saveScan, scanIndex } from './db';
import { libraryRoot, run, thumbPath, thumbsDir } from './files';
import type { Stream, Video } from './model';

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

async function scan() {
  await Promise.all(['ffprobe', 'ffmpeg'].map((program) => run(program, ['-version'], { timeout: 10_000 })));
  await mkdir(thumbsDir, { recursive: true });
  const previous = scanIndex();
  const files: { relativePath: string; sidecars: string[] }[] = [];
  for await (const file of videoFiles()) files.push(file);
  state.scanProgress = { phase: 'scanning', processed: 0, total: files.length };
  const seen = new Set<string>();
  const changed: Video[] = [];
  const errors: { relativePath: string; error: string }[] = [];
  const addedFiles: string[] = [];
  const changedFiles: string[] = [];
  let updated = 0;
  for (const { relativePath, sidecars } of files) {
    const normalized = relativePath.split(path.sep).join('/');
    const file = path.join(libraryRoot, relativePath);
    const id = createHash('sha256').update(libraryRoot).update('\0').update(normalized).digest('hex');
    seen.add(id);
    const old = previous.get(id);
    try {
      const info = await stat(file);
      const sameVideo = old && old.size === info.size && old.modified === info.mtimeMs;
      const haveThumbs = sameVideo && await thumbsExist(id);
      if (haveThumbs && JSON.stringify(old.evidence.sidecars) === JSON.stringify(sidecars)) continue;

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
      const exact = sidecars.find((name) => path.parse(name).name.toLowerCase() === path.parse(filename).name.toLowerCase());
      const detectedStatus = streams.some((stream) => stream.codec_type === 'subtitle') ? 'embedded'
        : exact ? 'sidecar' : /_zh\.mp4$/i.test(filename) || sidecars.length ? 'named-zh' : 'needs-visual-check';
      if (!haveThumbs) await thumbnails(file, id, duration);
      changed.push({
        id, relativePath: normalized, filename, folder: normalized.includes('/') ? normalized.split('/')[0] : '',
        size: info.size, modified: info.mtimeMs, duration, width: video.width ?? null, height: video.height ?? null,
        videoCodec: video.codec_name ?? null, audioCodec: audio?.codec_name ?? null,
        detectedStatus, evidence: { streams, sidecars }, sidecar: exact ?? sidecars[0] ?? null,
        watched: old?.watched ?? false, subtitleOverride: old?.subtitleOverride ?? null, subtitleStatus: detectedStatus,
      });
      if (old) {
        updated++;
        if (!sameVideo) changedFiles.push(normalized);
      } else addedFiles.push(normalized);
    } catch (error) {
      errors.push({ relativePath: normalized, error: error instanceof Error ? error.message : String(error) });
    } finally {
      state.scanProgress!.processed++;
    }
  }
  const removed = [...previous.keys()].filter((id) => !seen.has(id));
  saveScan(changed, removed);
  for (const id of removed) {
    await Promise.all(samples.map((_, index) => rm(thumbPath(id, index), { force: true })));
  }
  return {
    scanned: seen.size, added: addedFiles.length, updated, removed: removed.length, errors,
    report: {
      added: addedFiles.sort(),
      changed: changedFiles.sort(),
      removed: removed.map((id) => previous.get(id)!.relativePath).sort(),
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
