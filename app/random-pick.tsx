'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import type { Video } from '@/lib/model';

type PickedVideo = Pick<Video, 'id' | 'filename' | 'folder'>;

export default function RandomPick({ folder }: { folder: string }) {
  const [limit, setLimit] = useState(Boolean(folder));
  const [picked, setPicked] = useState<PickedVideo | null>(null);
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();

  function pick() {
    startTransition(async () => {
      setMessage('');
      setPicked(null);
      try {
        const query = limit && folder ? '?' + new URLSearchParams({ folder }) : '';
        const response = await fetch('/api/videos/random' + query, { cache: 'no-store' });
        if (!response.ok) throw new Error('Could not pick a video');
        const video: PickedVideo | null = await response.json();
        setPicked(video);
        if (!video) setMessage('No unwatched videos in this selection.');
      } catch {
        setMessage('Could not pick a video.');
      }
    });
  }

  return (
    <section className="library-section" aria-label="Random pick">
      <div className="inline-controls">
        <button type="button" disabled={pending} onClick={pick}>今晚睇咩</button>
        {folder && (
          <label className="watched">
            <input type="checkbox" checked={limit} onChange={(event) => setLimit(event.currentTarget.checked)} />
            Only {folder === '~root' ? 'the library root' : folder}
          </label>
        )}
      </div>
      <div aria-live="polite">
        {message && <p className="muted">{message}</p>}
        {picked && (
          <article className="random-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/videos/${picked.id}/thumb?n=1`} alt="" />
            <div>
              <h2>{picked.filename}</h2>
              <p className="muted">{picked.folder || 'Library root'}</p>
              <Link className="play-link primary" href={`/video/${picked.id}?play=1`}>Play</Link>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
