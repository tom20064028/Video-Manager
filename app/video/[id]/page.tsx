import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getVideo, listCollections, videoCollectionIds } from '@/lib/db';
import { durationText, sizeText } from '@/lib/model';
import Controls from './controls';
import VideoDetails from './details';
import CollectionPicker from '../../collection-picker';

export const dynamic = 'force-dynamic';

export default async function Player({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ play?: string }> }) {
  const [{ id }, { play }] = await Promise.all([params, searchParams]);
  const video = getVideo(id);
  if (!video) notFound();

  return (
    <main className="shell content player-page">
      <Link href="/" className="back-link">← Back to library</Link>
      <h1>{video.filename}</h1>
      <p className="muted">{video.folder || 'Library root'} · {durationText(video.duration)} · {sizeText(video.size)}
        {video.width && video.height ? ` · ${video.width} × ${video.height}` : ''}</p>
      <Controls key={id} id={id} sidecar={video.sidecar} watched={video.watched} detectedStatus={video.detectedStatus}
        subtitleOverride={video.subtitleOverride} autoPlay={play === '1'} />
      <VideoDetails key={id + '-details'} id={id} tags={video.tags} rating={video.rating} notes={video.notes} />
      <CollectionPicker videoId={id} collections={listCollections()} included={videoCollectionIds([id]).get(id) ?? []} />
      <section className="frames">
        <h2>Sample frames</h2>
        <p className="muted">Check these frames for subtitles burned into the video.</p>
        <div className="frames-grid">
          {[10, 50, 90].map((percent, index) => (
            <figure key={percent}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/videos/${id}/thumb?n=${index}`} alt={`Video frame at around ${percent}%`} loading="lazy" />
              <figcaption>{percent}% · {durationText(video.duration * percent / 100)}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}
