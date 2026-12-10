import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getStats, getVideo, listCollections, listVideos, videoCollectionIds } from '@/lib/db';
import { durationText, sizeText } from '@/lib/model';
import AppShell from '../../app-shell';
import CollectionPicker from '../../collection-picker';
import VideoDetails from './details';
import VideoCard from '../../video-card';
import Controls from './controls';
import RenameForm from './rename-form';
import SampleFrames from '@/app/sample-frames';

export const dynamic = 'force-dynamic';

export default async function Player({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const video = getVideo(id);
  if (!video) notFound();

  const related = listVideos(new URLSearchParams(), { relatedTo: video }).items;
  const subtitleStreams = video.evidence.streams.filter((stream) => stream.codec_type === 'subtitle');

  return (
    <AppShell stats={getStats()} active="Library">
      <main className="content player-page">
        <Link href="/" className="back-link">← Back to library</Link>
        <Controls key={id} id={id} sidecar={video.sidecar} watched={video.watched} detectedStatus={video.detectedStatus}
          subtitleOverride={video.subtitleOverride} lastPosition={video.lastPosition}
          heading={
            <header className="video-heading">
              <h1>{video.filename}</h1>
              <p className="muted">{video.folder || 'Library root'} · {durationText(video.duration)} · {sizeText(video.size)}
                {video.width && video.height ? ` · ${video.width} × ${video.height}` : ''}</p>
              <VideoDetails key={id} id={id} tags={video.tags} rating={video.rating} />
              <CollectionPicker videoId={id} collections={listCollections()} included={videoCollectionIds([id]).get(id) ?? []} />
              <RenameForm id={id} filename={video.filename} />
              <details className="evidence" open>
                <summary>Subtitle evidence</summary>
                <ul>
                  {subtitleStreams.map((stream) => <li key={stream.index}>Embedded stream {stream.index}{stream.codec_name ? ` · ${stream.codec_name}` : ''}</li>)}
                  {video.evidence.sidecars.map((sidecar) => <li key={sidecar}>{sidecar}</li>)}
                  {video.filename.toLowerCase().endsWith('_zh.mp4') && <li>Filename ends in _zh.mp4</li>}
                  {video.detectedStatus === 'needs-visual-check' && <li>No subtitle evidence found by the scan.</li>}
                  {video.detectedStatus === 'none' && <li>No subtitle evidence recorded.</li>}
                </ul>
              </details>
            </header>
          }
          frames={
            <section className="frames">
              <h2>Sample frames</h2>
              <p className="muted text-sm">Look for subtitles burned into the video.</p>
              <SampleFrames id={id} duration={video.duration} />
            </section>
          }
          upNext={
            <section className="up-next">
              <h2>Up Next</h2>
              {related.length ? <ul>{related.map((item) => <VideoCard key={item.id} video={item} />)}</ul>
                : <p className="muted">There are no other videos in this folder.</p>}
            </section>
          }
        />
      </main>
    </AppShell>
  );
}
