import type { Override } from './model';

export function parseFlags(body: unknown): { watched?: boolean; subtitleOverride?: Override | null } | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { watched, subtitleOverride } = body as Record<string, unknown>;
  if (watched === undefined && subtitleOverride === undefined) return null;
  if (watched !== undefined && typeof watched !== 'boolean') return null;
  if (subtitleOverride !== undefined && subtitleOverride !== null &&
      subtitleOverride !== 'subtitled' && subtitleOverride !== 'no-subtitles') return null;
  return { watched, subtitleOverride };
}
