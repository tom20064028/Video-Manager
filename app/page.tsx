import Link from 'next/link';
import { getStats, listTags, listVideos, recentlyAdded } from '@/lib/db';
import { durationText, labels, sizeText, statuses } from '@/lib/model';
import AppShell from './app-shell';
import VideoGrid from './video-grid';
import VideoCard from './video-card';
import RandomPick from './random-pick';
import LibraryFilters from './library-filters';

export const dynamic = 'force-dynamic';

function SubtitleStats({ stats }: { stats: ReturnType<typeof getStats> }) {
  const colors = ['#2dd4bf', '#60a5fa', '#c084fc', '#64748b', '#fbbf24', '#34d399', '#a1a1aa'];
  let offset = 0;
  const segments = statuses.flatMap((status, index) => {
    const count = stats.counts[status];
    if (!count) return [];
    const start = offset;
    offset += count;
    return [`${colors[index]} ${start / stats.totalVideos * 100}% ${offset / stats.totalVideos * 100}%`];
  });

  return (
    <section className="stats-panel">
      <h2>Subtitle status</h2>
      <p className="muted">Total duration · {durationText(stats.totalDuration)}</p>
      <div className="stats-breakdown">
        <div className="subtitle-donut" aria-hidden="true"
          style={{ background: segments.length ? `conic-gradient(${segments.join(', ')})` : undefined }}>
          <strong>{stats.totalVideos.toLocaleString()}</strong>
        </div>
        <ul className="status-list">
          {statuses.map((status, index) => (
            <li key={status}>
              <Link href={'/?subtitle=' + status}>
                <span className="status-swatch" aria-hidden="true" style={{ backgroundColor: colors[index] }} />
                <span>{labels[status]}</span>
                <strong>{stats.counts[status]}</strong>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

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

  const view = params.get('view');
  const selected = params.get('subtitle') ?? '';
  const recent = !view && ![...params.values()].some(Boolean) ? recentlyAdded() : [];
  const active = view === 'folders' ? 'Folders' : view === 'stats' ? 'Stats'
    : selected === 'needs-visual-check' ? 'Check subtitles' : folderValue ? undefined : 'Library';
  const chips = [
    ['', 'All', stats.totalVideos],
    ['embedded', 'Embedded', stats.counts.embedded],
    ['sidecar', 'Sidecar', stats.counts.sidecar],
    ['named-zh', 'Named-zh', stats.counts['named-zh']],
    ['needs-visual-check', 'Needs check', stats.counts['needs-visual-check']],
    ['without-subtitles', 'No subtitles', stats.counts.none + stats.counts['no-subtitles']],
    ['subtitled', 'Subtitled', stats.counts.subtitled],
  ] as const;
  const indicators = [
    ['Total videos', stats.totalVideos.toLocaleString()],
    ['Watched', stats.watchedVideos.toLocaleString()],
    ['Needs visual check', stats.counts['needs-visual-check'].toLocaleString()],
    ['Total size', sizeText(stats.totalSize)],
    ['Duplicate groups', stats.duplicateGroups.toLocaleString()],
  ];
  const kpis = (
    <dl className="kpi-strip" aria-label="Library statistics">
      {indicators.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );

  return (
    <AppShell stats={stats} params={params} active={active}>
      <main className="content">
        {view === 'folders' ? (
          <section className="overview">
            <h1>Folders</h1>
            {stats.folderCounts.length ? (
              <ul className="folder-list">
                {stats.folderCounts.map(({ folder, count }) => (
                  <li key={folder}>
                    <Link href={'/?' + new URLSearchParams({ folder: folder || '~root' })}>
                      <span>{folder || 'Library root'}</span><span>{count} {count === 1 ? 'video' : 'videos'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="empty">Scan the library to find folders.</p>}
          </section>
        ) : view === 'stats' ? (
          <section className="overview">
            <h1>Stats</h1>
            {kpis}
            <SubtitleStats stats={stats} />
            <div className="manage-actions"><Link className="button-link" href="/health">Manage library</Link><a className="button-link" href="/api/export.csv">Export CSV</a></div>
          </section>
        ) : <>
          {kpis}
          <RandomPick key={folderValue} folder={folderValue} />
          <nav className="subtitle-chips" aria-label="Filter by subtitle status">
            {chips.map(([status, label, count]) => {
              const query = new URLSearchParams(params);
              query.delete('page');
              if (status) query.set('subtitle', status);
              else query.delete('subtitle');
              const isActive = selected === status ||
                (status === 'without-subtitles' && ['none', 'no-subtitles'].includes(selected));
              return <Link key={status} href={query.size ? '/?' + query : '/'} aria-current={isActive ? 'true' : undefined}>
                {label} <span>{count}</span>
              </Link>;
            })}
          </nav>
          <LibraryFilters query={params.toString()} folders={stats.folders} tags={listTags()} />

          <p className="results">{total.toLocaleString()} {total === 1 ? 'video' : 'videos'}</p>
          {items.length === 0 ? <p className="empty">{stats.totalVideos ? 'No videos match these filters.' : <>Scan from <Link className="back-link" href="/health">Manage</Link> to add your MP4 files.</> }</p> : (
            <VideoGrid key={params.toString()} videos={items.map(({ id, filename, folder, size, duration, watched, subtitleStatus }) =>
              ({ id, filename, folder, size, duration, watched, subtitleStatus }))} />
          )}
          {recent.length > 0 && (
            <section className="library-section" aria-labelledby="recent-heading">
              <h2 id="recent-heading">Recently added</h2>
              <ul className="video-grid">{recent.map((video) => <VideoCard key={video.id} video={video} />)}</ul>
            </section>
          )}
          {pages > 1 && (
            <nav className="pager" aria-label="Library pages">
              {page > 1 && <Link href={pageUrl(page - 1)}>Previous</Link>}
              <span>Page {page} of {pages}</span>
              {page < pages && <Link href={pageUrl(page + 1)}>Next</Link>}
            </nav>
          )}
        </>}
      </main>
    </AppShell>
  );
}
