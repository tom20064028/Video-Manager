import { saveFlags } from '@/lib/db';
import { problem, type VideoContext } from '@/lib/http';
import type { Override } from '@/lib/model';

export async function POST(request: Request, { params }: VideoContext) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return problem('Expected a JSON object', 400);
  const { watched, subtitleOverride } = body as { watched?: unknown; subtitleOverride?: unknown };
  if (watched === undefined && subtitleOverride === undefined) return problem('Supply watched or subtitleOverride', 400);
  if (watched !== undefined && typeof watched !== 'boolean') return problem('watched must be a boolean', 400);
  if (subtitleOverride !== undefined && subtitleOverride !== null && subtitleOverride !== 'subtitled' && subtitleOverride !== 'no-subtitles') {
    return problem('Invalid subtitle override', 400);
  }
  const video = saveFlags((await params).id, watched, subtitleOverride as Override | null | undefined);
  return video ? Response.json(video) : problem('Video not found');
}
