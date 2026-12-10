import { getVideo } from '@/lib/db';
import { problem, type VideoContext } from '@/lib/http';

export async function GET(_: Request, { params }: VideoContext) {
  const video = getVideo((await params).id);
  return video ? Response.json(video) : problem('Video not found');
}
