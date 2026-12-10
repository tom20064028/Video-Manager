import { problem, type VideoContext } from '@/lib/http';
import { renameVideo, validFilename } from '@/lib/rename';

export async function POST(request: Request, { params }: VideoContext) {
  const body = await request.json().catch(() => null);
  if (!validFilename(body?.filename)) return problem('Enter a filename ending in .mp4 without path separators or reserved characters', 400);
  try {
    const result = await renameVideo((await params).id, body.filename);
    return 'video' in result ? Response.json(result.video) : problem(result.error, result.status);
  } catch (error) {
    console.error('Video rename failed', error);
    return problem('Could not rename the video. Check the folder permissions and file availability.', 500);
  }
}
