import { savePosition } from '@/lib/db';
import { problem, type VideoContext } from '@/lib/http';

export async function POST(request: Request, { params }: VideoContext) {
  const body = await request.json().catch(() => null);
  if (typeof body?.position !== 'number' || !Number.isFinite(body.position) || body.position < 0) {
    return problem('Position must be a non-negative number of seconds', 400);
  }
  const lastPosition = savePosition((await params).id, body.position);
  return lastPosition === null ? problem('Video not found') : Response.json({ lastPosition });
}
