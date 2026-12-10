import { saveFlags } from '@/lib/db';
import { parseFlags } from '@/lib/flag-input';
import { problem, type VideoContext } from '@/lib/http';

export async function POST(request: Request, { params }: VideoContext) {
  const flags = parseFlags(await request.json().catch(() => null));
  if (!flags) return problem('Supply a valid watched flag or subtitle override', 400);
  const video = saveFlags((await params).id, flags.watched, flags.subtitleOverride);
  return video ? Response.json(video) : problem('Video not found');
}
