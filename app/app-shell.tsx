import Link from 'next/link';
import type { getStats } from '@/lib/db';
import ScanButton from './scan-button';

type Props = {
  children: React.ReactNode;
  stats: ReturnType<typeof getStats>;
  params?: URLSearchParams;
  active?: 'Library' | 'Folders' | 'Check subtitles' | 'Stats';
};

export default function AppShell({ children, stats, params, active }: Props) {
  const links = [
    ['Library', '/'],
    ['Folders', '/?view=folders'],
    ['Check subtitles', '/?subtitle=needs-visual-check'],
    ['Stats', '/?view=stats'],
  ];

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
          {stats.folderCounts.map(({ folder, count }) => (
            <Link key={folder} href={'/?' + new URLSearchParams({ folder: folder || '~root' })}
              aria-current={params?.get('folder') === (folder || '~root') ? 'page' : undefined}>
              <span>{folder || 'Library root'}</span><small>{count}</small>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <form action="/" role="search" className="search-form" key={params?.toString()}>
            {params && [...params].filter(([name]) => !['q', 'page', 'view'].includes(name)).map(([name, value]) => (
              <input type="hidden" key={name} name={name} value={value} />
            ))}
            <input className="search-pill" type="search" name="q" aria-label="Search by filename"
              placeholder="Search by filename" defaultValue={params?.get('q') ?? ''} />
            <button type="submit">Search</button>
          </form>
        </header>
        {children}
      </div>
    </div>
  );
}
