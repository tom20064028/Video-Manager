import { allVideos } from '@/lib/db';

function csvField(value: string | number) {
  return '"' + String(value).replaceAll('"', '""') + '"';
}

export function GET() {
  const rows = allVideos().map((video) => [
    video.filename, video.folder, video.size, video.duration,
    video.width && video.height ? `${video.width}x${video.height}` : '',
    video.subtitleStatus,
  ]);
  const header = 'filename,folder,size,duration,resolution,subtitle status';
  return new Response([header, ...rows.map((row) => row.map(csvField).join(',')), ''].join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="video-library.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
