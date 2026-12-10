'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { durationText, labels, sizeText, type Override, type Video } from '@/lib/model';

type CardVideo = Pick<Video, 'id' | 'filename' | 'folder' | 'size' | 'duration' | 'watched' | 'subtitleStatus'>;

export default function VideoGrid({ videos }: { videos: CardVideo[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const ids = videos.filter((video) => selected.has(video.id)).map((video) => video.id);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function apply(event: React.FormEvent) {
    event.preventDefault();
    if (!ids.length || !action) return;
    setBusy(true);
    setResult('');
    const flags = action === 'watched' || action === 'unwatched'
      ? { watched: action === 'watched' }
      : { subtitleOverride: action === 'automatic' ? null : action as Override };
    try {
      const response = await fetch('/api/videos/bulk-flag', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids, ...flags }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? 'Could not update selected videos');
      setResult(`Updated ${data.updated} ${data.updated === 1 ? 'video' : 'videos'}`);
      setSelected(new Set());
      router.refresh();
    } catch (error) {
      setResult(error instanceof Error ? error.message : 'Could not update selected videos');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={apply} className="bulk-bar">
        <label className="watched">
          <input type="checkbox" checked={ids.length === videos.length} disabled={busy}
            onChange={(event) => setSelected(event.currentTarget.checked ? new Set(videos.map((video) => video.id)) : new Set())} />
          Select this page ({ids.length} selected)
        </label>
        <label className="bulk-action"><span className="sr-only">Bulk action</span>
          <select value={action} disabled={busy} onChange={(event) => setAction(event.currentTarget.value)}>
            <option value="">Bulk action</option>
            <option value="watched">Mark watched</option><option value="unwatched">Mark unwatched</option>
            <option value="subtitled">Has subtitles</option><option value="no-subtitles">No subtitles</option>
            <option value="automatic">Automatic subtitle status</option>
          </select>
        </label>
        <button type="submit" disabled={busy || !ids.length || !action}>Apply to selected</button>
        <span role="status" className="muted text-sm">{result}</span>
      </form>
      <ul className="video-grid">
        {videos.map((video) => (
          <li key={video.id} className="selectable-card">
            <label className="card-select">
              <input type="checkbox" checked={selected.has(video.id)} onChange={() => toggle(video.id)} disabled={busy} />
              <span className="sr-only">Select {video.filename}</span>
            </label>
            <Link className="video-card" href={'/video/' + video.id} prefetch={false}>
              <div className="poster">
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
    </>
  );
}
