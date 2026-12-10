import path from 'node:path';
import { getVideo } from '@/lib/db';
import { libraryFile, run } from '@/lib/files';
import { problem, type VideoContext } from '@/lib/http';

export async function GET(_: Request, { params }: VideoContext) {
  const video = getVideo((await params).id);
  if (!video?.sidecar) return problem('Sidecar not found');
  const source = await libraryFile(path.join(path.dirname(video.relativePath), video.sidecar));
  if (!source) return problem('Sidecar not found');
  try {
    const { stdout } = await run('ffmpeg', ['-v', 'error', '-i', source.file, '-map', '0:s:0', '-f', 'webvtt', 'pipe:1'],
      { timeout: 30_000, maxBuffer: 16 * 1024 * 1024, windowsHide: true });
    return new Response(stdout, { headers: { 'Content-Type': 'text/vtt; charset=utf-8', 'Cache-Control': 'no-cache' } });
  } catch {
    return problem('Sidecar could not be converted to WebVTT', 422);
  }
}
