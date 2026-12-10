import { listVideos } from '@/lib/db';

export function GET(request: Request) {
  return Response.json(listVideos(new URL(request.url).searchParams));
}
