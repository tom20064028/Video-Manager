import { parseBackup, restoreBackup } from '@/lib/backup';
import { problem } from '@/lib/http';

export async function POST(request: Request) {
  const entries = parseBackup(await request.json().catch(() => null));
  if (!entries) return problem('Invalid video manager backup', 400);
  return Response.json(await restoreBackup(entries));
}
