import { problem } from '@/lib/http';
import { scanLibrary } from '@/lib/scan';

export async function GET() {
  try {
    return Response.json(await scanLibrary(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return problem(error instanceof Error ? error.message : 'Scan failed', 500);
  }
}
