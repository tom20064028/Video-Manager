import Link from 'next/link';
import AppShell from '@/app/app-shell';
import { getStats } from '@/lib/db';
import { duplicateGroups } from '@/lib/db';
import { durationText, labels, sizeText } from '@/lib/model';

export const dynamic = 'force-dynamic';

export default function Duplicates() {
  const groups = duplicateGroups();
  return (
    <AppShell stats={getStats()} active="Duplicates">
    <main className="content">
      <h1>Duplicates</h1>
      <p className="muted mt-3">Files are grouped by matching fingerprints or by equal byte size and durations within one second.</p>
      {groups.length === 0 ? <p className="empty mt-5">No duplicate groups found.</p> : (
        <div className="duplicate-groups">
          {groups.map((group) => (
            <section className="stats-panel" key={group[0].id}>
              <h2>{group.length} matching files</h2>
              <ul className="duplicate-list">
                {group.map((video) => (
                  <li key={video.id}>
                    <Link href={'/video/' + video.id} prefetch={false}>{video.relativePath}</Link>
                    <span className="muted">{sizeText(video.size)} · {durationText(video.duration)}</span>
                    <span className="badge" data-status={video.subtitleStatus}>{labels[video.subtitleStatus]}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
    </AppShell>
  );
}
