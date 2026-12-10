import { problem } from '@/lib/http';
import { getScanProgress, scanLibrary } from '@/lib/scan';

export async function GET(request: Request) {
  if (new URL(request.url).searchParams.has('progress')) {
    return Response.json(getScanProgress(), { headers: { 'Cache-Control': 'no-store' } });
  }
  try {
    return Response.json(await scanLibrary(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return problem(error instanceof Error ? error.message : 'Scan failed', 500);
  }
}
