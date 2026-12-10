import { randomVideo } from '@/lib/db';

export function GET(request: Request) {
  return Response.json(randomVideo(new URL(request.url).searchParams.get('folder')));
}
