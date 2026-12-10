import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { getVideo } from '@/lib/db';
import { libraryFile } from '@/lib/files';
import { problem, type VideoContext } from '@/lib/http';

function byteRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const [first, last] = [match[1], match[2]];
  const suffix = !first;
  const start = suffix ? Math.max(0, size - Number(last)) : Number(first);
  const end = suffix || !last ? size - 1 : Math.min(size - 1, Number(last));
  return start <= end && start < size ? { start, end } : null;
}

async function stream(request: Request, { params }: VideoContext) {
  const video = getVideo((await params).id);
  const source = video && await libraryFile(video.relativePath);
  if (!source) return request.method === 'HEAD' ? new Response(null, { status: 404 }) : problem('Video not found');
  const { file, info: { size } } = source;
  const headers = new Headers({ 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
  const requested = request.headers.get('range');
  const range = requested ? byteRange(requested, size) : null;
  if (requested && !range) {
    headers.set('Content-Range', 'bytes */' + size);
    return new Response(null, { status: 416, headers });
  }
  headers.set('Content-Length', String(range ? range.end - range.start + 1 : size));
  if (range) headers.set('Content-Range', `bytes ${range.start}-${range.end}/${size}`);
  const body = request.method === 'HEAD' ? null
    : Readable.toWeb(createReadStream(file, range ?? {})) as ReadableStream<Uint8Array>;
  return new Response(body, { status: range ? 206 : 200, headers });
}

export { stream as GET, stream as HEAD };
