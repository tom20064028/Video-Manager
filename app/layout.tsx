import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Video Manager',
  description: 'Browse and review your local video library.',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="masthead">
          <div className="shell flex items-center justify-between">
            <Link href="/" className="brand"><span aria-hidden="true">▶</span> Video Manager</Link>
            <nav className="inline-controls" aria-label="Main navigation">
              <Link href="/" className="nav-link">Library</Link>
              <Link href="/collections" className="nav-link">Collections</Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
