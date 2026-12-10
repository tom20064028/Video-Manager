import { randomUnwatched } from '@/lib/db';

export function GET(request: Request) {
  return Response.json(randomUnwatched(new URL(request.url).searchParams.get('folder')));
}
