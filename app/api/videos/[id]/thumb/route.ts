import { readFile } from 'node:fs/promises';
import { getVideo } from '@/lib/db';
import { thumbPath } from '@/lib/files';
import { problem, type VideoContext } from '@/lib/http';

export async function GET(request: Request, { params }: VideoContext) {
  const { id } = await params;
  const index = new URL(request.url).searchParams.get('n');
  if (index !== '0' && index !== '1' && index !== '2') return problem('n must be 0, 1, or 2', 400);
  if (!getVideo(id)) return problem('Video not found');
  try {
    return new Response(await readFile(thumbPath(id, Number(index))), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-cache' } });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return problem('Thumbnail not found');
    throw error;
  }
}
