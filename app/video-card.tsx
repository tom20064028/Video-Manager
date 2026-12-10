import Link from 'next/link';
import { durationText, labels, sizeText, type Video } from '@/lib/model';

export default function VideoCard({ video, selection, supplement }: { video: Pick<Video, 'id' | 'filename' | 'folder' | 'size' | 'duration' | 'watched' | 'subtitleStatus'>; selection?: React.ReactNode; supplement?: React.ReactNode }) {
  return (
    <li className={selection ? 'selectable-card' : undefined}>
      {selection}
      <Link className="video-card" href={'/video/' + video.id} prefetch={false}>
        <div className="poster">
          <img src={`/api/videos/${video.id}/thumb?n=1`} alt="" loading="lazy" />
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
