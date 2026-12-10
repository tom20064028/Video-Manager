import { exportBackup } from '@/lib/backup';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(exportBackup(), {
    headers: {
      'Content-Disposition': 'attachment; filename="video-manager-backup.json"',
      'Cache-Control': 'no-store',
    },
  });
}
