import Link from 'next/link';
import type { getStats } from '@/lib/db';
import ScanButton from './scan-button';

import LibrarySearch from './library-search';

type Props = {
  children: React.ReactNode;
  stats: ReturnType<typeof getStats>;
  params?: URLSearchParams;
  active?: 'Library' | 'Folders' | 'Check subtitles' | 'Duplicates' | 'Collections' | 'Stats';
};

export default function AppShell({ children, stats, params, active }: Props) {
  const links = [
    ['Library', '/'],
    ['Folders', '/?view=folders'],
    ['Check subtitles', '/check-subtitles'],
    ['Duplicates', '/duplicates'],
    ['Collections', '/collections'],
    ['Stats', '/?view=stats'],
  ];

  function folderUrl(folder?: string) {
    const query = new URLSearchParams(params);
    query.delete('page');
    query.delete('view');
    if (folder === undefined) query.delete('folder');
    else query.set('folder', folder || '~root');
    return query.size ? '/?' + query : '/';
  }

  return (
    <div className="app-shell">
      <input className="nav-toggle" type="checkbox" id="nav-toggle" aria-label="Show navigation" aria-controls="sidebar" />
      <label className="nav-toggle-label" htmlFor="nav-toggle">☰ <span>Menu</span></label>
      <aside id="sidebar" className="sidebar">
        <Link href="/" className="brand"><span aria-hidden="true">▶</span> Video Manager</Link>
        <nav aria-label="Main navigation">
          {links.map(([label, href]) => (
            <Link key={label} href={href} aria-current={active === label ? 'page' : undefined}>{label}</Link>
          ))}
          <ScanButton />
        </nav>
        <nav className="folder-nav" aria-label="Library folders">
          <h2>Folders</h2>
          <Link href={folderUrl()} aria-current={!params?.get('folder') ? 'page' : undefined}>
            <span>All folders</span><small>{stats.totalVideos}</small>
          </Link>
          {stats.folderCounts.map(({ folder, count }) => (
            <Link key={folder} href={folderUrl(folder)}
              aria-current={params?.get('folder') === (folder || '~root') ? 'page' : undefined}>
              <span>{folder || 'Library root'}</span><small>{count}</small>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <LibrarySearch query={params?.toString() ?? ''} />
        </header>
        {children}
      </div>
    </div>
  );
}
