import AppShell from '@/app/app-shell';
import BackupControls from '@/app/backup-controls';
import ScanButton from '@/app/scan-button';
import { getFolderStats, getStats } from '@/lib/db';
import { durationText, labels, sizeText, statuses } from '@/lib/model';

export const dynamic = 'force-dynamic';

const statusColors = ['#7dd3a8', '#89b1ff', '#d7a0f4', '#aeb6c2', '#f3bc72', '#46bfae', '#f295a5'];

function FolderChart({ title, folders, metric, format }: {
  title: string;
  folders: ReturnType<typeof getFolderStats>;
  metric: 'videos' | 'bytes';
  format: (value: number) => string;
}) {
  const max = folders.reduce((largest, folder) => Math.max(largest, folder[metric]), 1);
  return (
    <figure className="stats-panel">
      <h2>{title}</h2>
      <ul className="folder-bars" role="list">
        {folders.map((folder) => (
          <li key={folder.folder}>
            <div><span>{folder.folder || 'Library root'}</span><strong>{format(folder[metric])}</strong></div>
            <div className="bar-track" aria-hidden="true"><span style={{ width: `${folder[metric] / max * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export default function Health() {
  const stats = getStats();
  const folders = getFolderStats();
  const percent = (count: number) => stats.totalVideos ? (count / stats.totalVideos).toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 1 }) : '—';
  const covered = stats.counts.embedded + stats.counts.sidecar + stats.counts['named-zh'] + stats.counts.subtitled;
  let offset = 0;
  const segments = statuses.map((status, index) => {
    const count = stats.counts[status];
    const start = offset;
    offset += count;
    return { status, count, color: statusColors[index], start };
  });
  const gradient = segments.filter(({ count }) => count > 0)
    .map(({ color, start, count }) => `${color} ${start / stats.totalVideos}turn ${(start + count) / stats.totalVideos}turn`)
    .join(', ');

  return (
    <AppShell stats={stats} active="Manage">
    <main className="content">
      <div className="title-row"><h1>Library health</h1></div>
      <section className="stats-panel manage-panel" aria-label="Library management">
        <ScanButton />
        <div className="manage-actions"><a className="button-link" href="/api/export.csv">Export CSV</a><BackupControls /></div>
      </section>
      <section className="stats-panel mt-4" aria-label="Health totals">
        <dl className="totals health-totals">
          <div><dt>Subtitle coverage</dt><dd>{percent(covered)}</dd></div>
          <div><dt>Watched</dt><dd>{percent(stats.totalWatched)}</dd></div>
          <div><dt>Total size</dt><dd>{sizeText(stats.totalSize)}</dd></div>
          <div><dt>Total duration</dt><dd>{durationText(stats.totalDuration)}</dd></div>
          <div><dt>Needs visual check</dt><dd>{stats.counts['needs-visual-check'].toLocaleString()}</dd></div>
        </dl>
      </section>
      {stats.totalVideos === 0 ? <p className="empty mt-4">Scan the library to see health charts.</p> : (
        <div className="health-charts">
          <FolderChart title="Videos per folder" folders={folders} metric="videos" format={(value) => value.toLocaleString()} />
          <figure className="stats-panel">
            <h2>Subtitle status</h2>
            <div className="donut" style={{ background: `conic-gradient(${gradient})` }} aria-hidden="true">
              <strong>{stats.totalVideos.toLocaleString()}</strong>
            </div>
            <ul className="chart-legend" role="list">
              {segments.map(({ status, count, color }) => (
                <li key={status}><span style={{ background: color }} aria-hidden="true" />{labels[status]}<strong>{count.toLocaleString()}</strong></li>
              ))}
            </ul>
          </figure>
          <FolderChart title="Total size per folder" folders={folders} metric="bytes" format={sizeText} />
        </div>
      )}
    </main>
    </AppShell>
  );
}
