import path from 'node:path';
import type { DetectedStatus, Stream } from './model';

export function subtitleInfo(filename: string, streams: Stream[], sidecars: string[]) {
  const stem = path.parse(filename).name.toLowerCase();
  const exact = sidecars.find((file) => path.parse(file).name.toLowerCase() === stem);
  const detectedStatus: DetectedStatus = streams.some((stream) => stream.codec_type === 'subtitle') ? 'embedded'
    : exact ? 'sidecar' : /_zh\.mp4$/i.test(filename) || sidecars.length ? 'named-zh' : 'needs-visual-check';
  return { detectedStatus, sidecar: exact ?? sidecars[0] ?? null };
}
