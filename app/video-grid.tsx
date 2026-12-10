import Link from 'next/link';
import { videoCollectionIds } from '@/lib/db';
import { durationText, labels, sizeText, type Video } from '@/lib/model';
import CollectionPicker from './collection-picker';

export default function VideoGrid({ items, collections }: {
  items: Video[];
  collections: { id: string; name: string }[];
}) {
  const memberships = videoCollectionIds(items.map(({ id }) => id));
  return (
    <ul className="video-grid">
      {items.map((video) => (
        <li className="video-card" key={video.id}>
          <Link className="card-link" href={'/video/' + video.id} prefetch={false}>
            <div className="poster">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/videos/${video.id}/thumb?n=1`} alt="" loading="lazy" />
              <span className="duration">{durationText(video.duration)}</span>
            </div>
            <div className="card-body">
              <h2>{video.filename}</h2>
              <p className="muted text-sm">{video.folder || 'Library root'} · {sizeText(video.size)}{video.watched ? ' · Watched' : ''}</p>
              <div className="status-list">
                <span className="badge" data-status={video.subtitleStatus}>{labels[video.subtitleStatus]}</span>
                {video.rating !== null && <span className="badge" aria-label={`Rating ${video.rating} out of 5`}>★ {video.rating}/5</span>}
              </div>
            </div>
          </Link>
          <div className="card-actions">
            {video.tags.length > 0 && (
              <ul className="status-list" aria-label="Tags">
                {video.tags.map((tag) => <li key={tag}><Link className="badge" href={'/?' + new URLSearchParams({ tag })}>{tag}</Link></li>)}
              </ul>
            )}
            <CollectionPicker videoId={video.id} collections={collections} included={memberships.get(video.id) ?? []} />
          </div>
        </li>
      ))}
    </ul>
  );
}
