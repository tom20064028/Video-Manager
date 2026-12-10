import type { Override } from './model';

export function parseFlags(body: unknown): { subtitleOverride: Override | null } | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { subtitleOverride } = body as Record<string, unknown>;
  if (subtitleOverride !== null &&
      subtitleOverride !== 'subtitled' && subtitleOverride !== 'no-subtitles') return null;
  return { subtitleOverride };
}
