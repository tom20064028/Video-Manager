import Link from 'next/link';
import { getStats, listVideos } from '@/lib/db';
import { durationText, labels, sizeText, statuses } from '@/lib/model';
import ScanButton from './scan-button';

export const dynamic = 'force-dynamic';

export default async function Library({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string' && value) params.set(key, value);
    if (key === 'folder' && value === '~root') params.set(key, '');
  }
  const stats = getStats();
  const { items, total, page, pages } = listVideos(params);
  const folderValue = params.has('folder') ? params.get('folder') || '~root' : '';
  function pageUrl(number: number) {
    const query = new URLSearchParams(params);
    if (query.get('folder') === '') query.set('folder', '~root');
    query.set('page', String(number));
    return '/?' + query;
  }

  return (
    <main className="shell content">
      <div className="title-row">
        <h1>Video library</h1>
        <ScanButton />
      </div>

      <section aria-label="Library statistics" className="stats-panel">
        <dl className="totals">
          <div><dt>Videos</dt><dd>{Number(stats.totalVideos).toLocaleString()}</dd></div>
          <div><dt>Total size</dt><dd>{sizeText(Number(stats.totalSize))}</dd></div>
          <div><dt>Total duration</dt><dd>{durationText(Number(stats.totalDuration))}</dd></div>
        </dl>
        <ul className="status-list">
          {statuses.map((status) => (
            <li key={status} className="badge" data-status={status}>{labels[status]} <strong>{stats.counts[status]}</strong></li>
          ))}
        </ul>
      </section>

      <form key={params.toString()} action="/" className="filters">
        <label className="search">Search<input name="q" type="search" placeholder="Search by filename" defaultValue={params.get('q') ?? ''} /></label>
        <label>Folder<select name="folder" defaultValue={folderValue}>
          <option value="">All folders</option>
          {stats.folders.map((folder) => <option key={folder} value={folder || '~root'}>{folder || 'Library root'}</option>)}
        </select></label>
        <label>Subtitles<select name="subtitle" defaultValue={params.get('subtitle') ?? ''}>
          <option value="">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
        </select></label>
        <label>Watched<select name="watched" defaultValue={params.get('watched') ?? ''}>
          <option value="">All videos</option><option value="true">Watched</option><option value="false">Unwatched</option>
        </select></label>
        <label>Sort by<select name="sort" defaultValue={params.get('sort') ?? 'filename'}>
          <option value="filename">Filename</option><option value="duration">Duration</option>
          <option value="size">Size</option><option value="modified">Modified time</option>
        </select></label>
        <label>Order<select name="order" defaultValue={params.get('order') ?? 'asc'}>
          <option value="asc">Ascending</option><option value="desc">Descending</option>
        </select></label>
        <button type="submit">Apply</button>
      </form>

      <p className="results">{total.toLocaleString()} {total === 1 ? 'video' : 'videos'}</p>
      {items.length === 0 ? <p className="empty">{Number(stats.totalVideos) ? 'No videos match these filters.' : 'Scan the library to add your MP4 files.'}</p> : (
        <ul className="video-grid">
          {items.map((video) => (
            <li key={video.id}>
              <Link className="video-card" href={'/video/' + video.id} prefetch={false}>
                <div className="poster">
                  {/* Local thumbnails already have a fixed width. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/videos/${video.id}/thumb?n=1`} alt="" loading="lazy" />
                  <span className="duration">{durationText(video.duration)}</span>
                </div>
                <div className="card-body">
                  <h2>{video.filename}</h2>
                  <p className="muted text-sm">{video.folder || 'Library root'} · {sizeText(video.size)}{video.watched ? ' · Watched' : ''}</p>
                  <span className="badge" data-status={video.subtitleStatus}>{labels[video.subtitleStatus]}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="pager" aria-label="Library pages">
          {page > 1 && <Link href={pageUrl(page - 1)}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={pageUrl(page + 1)}>Next</Link>}
        </nav>
      )}
    </main>
  );
}
