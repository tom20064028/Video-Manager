export const detectedStatuses = ['embedded', 'sidecar', 'named-zh', 'none', 'needs-visual-check'] as const;
export const overrides = ['subtitled', 'no-subtitles'] as const;
export const statuses = [...detectedStatuses, ...overrides];

export type DetectedStatus = typeof detectedStatuses[number];
export type Override = typeof overrides[number];

export const labels: Record<typeof statuses[number], string> = {
  embedded: 'Embedded',
  sidecar: 'Sidecar',
  'named-zh': 'Named ZH',
  none: 'None',
  'needs-visual-check': 'Needs visual check',
  subtitled: 'Subtitled',
  'no-subtitles': 'No subtitles',
};

export interface Video {
  id: string;
  relativePath: string;
  filename: string;
  folder: string;
  size: number;
  duration: number;
  width: number | null;
  height: number | null;
  videoCodec: string | null;
  audioCodec: string | null;
  modified: number;
  firstSeen: number | null;
  tags: string[];
  rating: number | null;
  fileHash: string | null;
  lastPosition: number | null;
  detectedStatus: DetectedStatus;
  evidence: { streams: Stream[]; sidecars: string[] };
  sidecar: string | null;
  watched: boolean;
  subtitleOverride: Override | null;
  subtitleStatus: DetectedStatus | Override;
}

export interface Stream {
  index: number;
  codec_type: string;
  codec_name?: string;
  disposition?: { attached_pic?: number };
  width?: number;
  height?: number;
}

export function durationText(seconds: number) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  return [Math.floor(minutes / 60), minutes % 60, total % 60]
    .map((part) => String(part).padStart(2, '0')).join(':');
}

export function sizeText(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  const unit = Math.min(4, Math.floor(Math.log(bytes) / Math.log(1024)));
  return (bytes / 1024 ** unit).toFixed(1) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB'][unit];
}
