import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Video Manager',
  description: 'Browse and review your local video library.',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
