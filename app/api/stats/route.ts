import { getStats } from '@/lib/db';

export function GET() {
  return Response.json(getStats());
}
