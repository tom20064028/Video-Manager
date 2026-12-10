import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getVideo } from '@/lib/db';
import { durationText, sizeText } from '@/lib/model';
import Controls from './controls';
import RenameForm from './rename-form';
import SampleFrames from '@/app/sample-frames';

export const dynamic = 'force-dynamic';

export default async function Player({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const video = getVideo(id);
  if (!video) notFound();

  return (
    <main className="shell content player-page">
      <Link href="/" className="back-link">← Back to library</Link>
      <h1>{video.filename}</h1>
      <p className="muted">{video.folder || 'Library root'} · {durationText(video.duration)} · {sizeText(video.size)}
        {video.width && video.height ? ` · ${video.width} × ${video.height}` : ''}</p>
      <Controls key={id} id={id} sidecar={video.sidecar} watched={video.watched} detectedStatus={video.detectedStatus}
        subtitleOverride={video.subtitleOverride} lastPosition={video.lastPosition} />
      <RenameForm id={id} filename={video.filename} />
      <section className="frames">
        <h2>Sample frames</h2>
        <p className="muted">Check these frames for subtitles burned into the video.</p>
        <SampleFrames id={id} duration={video.duration} />
      </section>
    </main>
  );
}
