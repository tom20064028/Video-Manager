import Link from 'next/link';
import { getStats, listVideos } from '@/lib/db';
import { durationText, labels, sizeText, statuses } from '@/lib/model';
import LibraryFilters from './library-filters';
import ScanButton from './scan-button';
import VideoGrid from './video-grid';

export const dynamic = 'force-dynamic';

export default async function Library({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string' && value) params.set(key, value);
  }
  const stats = getStats();
  const { items, total, page, pages } = listVideos(params);
  const folderValue = params.get('folder') ?? '';
  function pageUrl(number: number) {
    const query = new URLSearchParams(params);
    query.set('page', String(number));
    return '/?' + query;
  }

  function folderUrl(folder?: string) {
    const query = new URLSearchParams(params);
    query.delete('page');
    if (folder === undefined) query.delete('folder');
    else query.set('folder', folder || '~root');
    return query.size ? '/?' + query : '/';
  }

  return (
    <main className="shell content">
      <div className="title-row">
        <h1>Video library</h1>
        <div className="dashboard-actions">
          <a className="button-link" href="/api/export.csv">Export CSV</a>
          <ScanButton />
        </div>
      </div>

      <section aria-label="Library statistics" className="stats-panel">
        <dl className="totals">
          <div><dt>Videos</dt><dd>{stats.totalVideos.toLocaleString()}</dd></div>
          <div><dt>Total size</dt><dd>{sizeText(stats.totalSize)}</dd></div>
          <div><dt>Total duration</dt><dd>{durationText(stats.totalDuration)}</dd></div>
          <div><dt>Watched</dt><dd>{stats.totalWatched}</dd></div>
          <div><dt><Link href="/check-subtitles">Needs visual check</Link></dt><dd>{stats.totalNeedsVisualCheck}</dd></div>
          <div><dt><Link href="/duplicates">Duplicate groups</Link></dt><dd>{stats.duplicateGroups}</dd></div>
        </dl>
        <ul className="status-list">
          {statuses.map((status) => (
            <li key={status} className="badge" data-status={status}>{labels[status]} <strong>{stats.counts[status]}</strong></li>
          ))}
        </ul>
      </section>

      <div className="library-layout">
        <aside>
          <nav className="folder-sidebar" aria-label="Browse by folder">
            <h2>Folders</h2>
            <Link aria-current={!folderValue ? 'page' : undefined} href={folderUrl()}>All folders <span>{stats.totalVideos}</span></Link>
            {stats.folderCounts.map(({ folder, count }) => (
              <Link key={folder} aria-current={folderValue === (folder || '~root') ? 'page' : undefined} href={folderUrl(folder)}
                prefetch={false}>{folder || 'Library root'} <span>{count}</span></Link>
            ))}
          </nav>
        </aside>
        <section aria-label="Video results">
          <LibraryFilters query={params.toString()} folders={stats.folders} />

          <p className="results">{total.toLocaleString()} {total === 1 ? 'video' : 'videos'}</p>
          {items.length === 0 ? <p className="empty">{stats.totalVideos ? 'No videos match these filters.' : 'Scan the library to add your MP4 files.'}</p> : (
            <VideoGrid key={params.toString()} videos={items.map(({ id, filename, folder, size, duration, watched, subtitleStatus }) =>
              ({ id, filename, folder, size, duration, watched, subtitleStatus }))} />
          )}
          {pages > 1 && (
            <nav className="pager" aria-label="Library pages">
              {page > 1 && <Link href={pageUrl(page - 1)}>Previous</Link>}
              <span>Page {page} of {pages}</span>
              {page < pages && <Link href={pageUrl(page + 1)}>Next</Link>}
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
