'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { durationText, labels, sizeText, type Video } from '@/lib/model';

export default function VideoCard({ video, selection, supplement }: { video: Pick<Video, 'id' | 'filename' | 'folder' | 'size' | 'duration' | 'watched' | 'subtitleStatus'>; selection?: React.ReactNode; supplement?: React.ReactNode }) {
  const [frame, setFrame] = useState<number | null>(null);
  const previewing = frame !== null;

  useEffect(() => {
    if (!previewing) return;
    const timer = window.setInterval(() => setFrame((current) => current === null ? null : (current + 1) % 3), 800);
    return () => window.clearInterval(timer);
  }, [previewing]);

  return (
    <li className={selection ? 'selectable-card' : undefined}>
      {selection}
      <Link className="video-card" href={'/video/' + video.id} prefetch={false}
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') setFrame(1); }}
        onPointerLeave={() => setFrame(null)}>
        <div className="poster">
          <img src={`/api/videos/${video.id}/thumb?n=${frame ?? 1}`} alt="" loading="lazy" />
          <span className="badge" data-status={video.subtitleStatus}>{labels[video.subtitleStatus]}</span>
          <span className="duration">{durationText(video.duration)}</span>
        </div>
        <div className="card-body">
          <p className="card-title">{video.filename}</p>
          <p className="card-meta">{video.folder || 'Library root'} · {durationText(video.duration)} · {sizeText(video.size)}{video.watched ? ' · Watched' : ''}</p>
        </div>
      </Link>
      {supplement}
    </li>
  );
}
