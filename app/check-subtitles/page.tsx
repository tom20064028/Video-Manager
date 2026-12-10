import Link from 'next/link';
import AppShell from '@/app/app-shell';
import { getStats } from '@/lib/db';
import { listVideos } from '@/lib/db';
import SampleFrames from '@/app/sample-frames';
import ReviewActions from './review-actions';

export const dynamic = 'force-dynamic';

export default async function CheckSubtitles({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { items, total } = listVideos(new URLSearchParams({ subtitle: 'needs-visual-check' }));
  const { id } = await searchParams;
  const current = items.find((video) => video.id === id) ?? items[0];
  return (
    <AppShell stats={getStats()} active="Check subtitles">
    <main className="content">
      <h1>Check subtitles</h1>
      {current ? (
        <>
          <p className="muted mt-3">{total} {total === 1 ? 'video' : 'videos'} to check. Inspect the frames for burned-in subtitles.</p>
          <section className="stats-panel mt-5">
            <h2 className="wrap-anywhere text-xl">{current.filename}</h2>
            <Link className="back-link text-sm" href={'/video/' + current.id}>Open player</Link>
            <SampleFrames id={current.id} duration={current.duration} />
            <ReviewActions key={current.id} id={current.id} />
          </section>
          {items.length > 1 && (
            <section className="mt-6">
              <h2>Review queue</h2>
              <ul className="review-queue">
                {items.filter((video) => video.id !== current.id).map((video) => (
                  <li key={video.id}><Link href={'/check-subtitles?id=' + video.id} prefetch={false}>{video.relativePath}</Link></li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : <p className="empty mt-5" role="status">No videos need a visual check.</p>}
    </main>
    </AppShell>
  );
}
