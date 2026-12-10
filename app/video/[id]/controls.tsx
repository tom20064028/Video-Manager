'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { labels, overrides, type Override, type Video } from '@/lib/model';

type Props = Pick<Video, 'id' | 'sidecar' | 'watched' | 'detectedStatus' | 'subtitleOverride' | 'lastPosition'> & {
  heading: React.ReactNode;
  frames: React.ReactNode;
  upNext: React.ReactNode;
};

export default function Controls({ id, sidecar, watched, detectedStatus, subtitleOverride, lastPosition, heading, frames, upNext }: Props) {
  const router = useRouter();
  const player = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(-1);
  const lastSent = useRef({ seconds: lastPosition, time: 0 });
  const hasPlayback = useRef(false);
  const initialized = useRef(false);
  const [flags, setFlags] = useState({ watched, subtitleOverride });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const key = 'video-manager:v1:position:' + id;

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    function resume() {
      if (initialized.current) return;
      initialized.current = true;
      let position = lastPosition;
      if (position === null) {
        try {
          position = Number(localStorage.getItem(key));
        } catch {
          // Browser storage can be unavailable.
        }
      }
      if (video && position !== null && position > 0 && position < video.duration) {
        video.currentTime = position;
      }
    }
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) resume();
    else video.addEventListener('loadedmetadata', resume, { once: true });
    return () => video.removeEventListener('loadedmetadata', resume);
  }, [key, lastPosition]);

  const savePosition = useCallback((video: HTMLVideoElement, immediate = false) => {
    if (!hasPlayback.current || !Number.isFinite(video.duration)) return;
    const seconds = video.ended ? 0 : Math.floor(video.currentTime * 10) / 10;
    const localSeconds = Math.floor(seconds);
    if (localSeconds !== lastSaved.current) {
      lastSaved.current = localSeconds;
      try {
        localStorage.setItem(key, String(seconds));
      } catch {
        // Server persistence works independently of local storage.
      }
    }
    const now = Date.now();
    if (seconds === lastSent.current.seconds || (!immediate && now - lastSent.current.time < 5000)) return;
    lastSent.current = { seconds, time: now };
    void fetch(`/api/videos/${id}/position`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ position: seconds }),
      keepalive: true,
    }).then((response) => {
      if (!response.ok) throw new Error('Could not save playback position');
    }).catch(() => {
      if (lastSent.current.time === now) lastSent.current.seconds = null;
    });
  }, [id, key]);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    const flush = () => savePosition(video, true);
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flushWhenHidden);
      flush();
    };
  }, [savePosition]);

  async function save(patch: Partial<typeof flags>) {
    const previous = flags;
    setFlags({ ...previous, ...patch });
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch(`/api/videos/${id}/flag`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not save flags');
      setFlags({ watched: result.watched, subtitleOverride: result.subtitleOverride });
      setMessage('Flags saved');
      router.refresh();
    } catch (error) {
      setFlags(previous);
      setMessage(error instanceof Error ? error.message : 'Could not save flags');
    } finally {
      setSaving(false);
    }
  }

  const status = flags.subtitleOverride ?? detectedStatus;

  return (
    <div className="player-layout">
      <div className="playback">
        <video ref={player} controls playsInline preload="metadata" src={`/api/stream/${id}`}
          onPlay={() => { hasPlayback.current = true; }}
          onSeeking={() => { hasPlayback.current = true; }}
          onSeeked={(event) => savePosition(event.currentTarget, true)}
          onTimeUpdate={(event) => savePosition(event.currentTarget)}
          onPause={(event) => savePosition(event.currentTarget, true)}
          onEnded={(event) => savePosition(event.currentTarget, true)}>
          {sidecar && <track kind="subtitles" label={sidecar} src={`/api/videos/${id}/subtitle`} default />}
        </video>
        <label className="speed">Playback speed<select defaultValue="1" onChange={(event) => {
          if (player.current) player.current.playbackRate = Number(event.currentTarget.value);
        }}>
          {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
        </select></label>
      </div>
      <aside className="detail-panel" aria-label="Video details">
        {heading}
        <section className="subtitle-details">
          <h2>Subtitles</h2>
          <span className="badge" data-status={status}>{labels[status]}</span>
          <p className="muted text-sm">Automatic detection · {labels[detectedStatus]}</p>
          <div className="override-buttons" role="group" aria-label="Subtitle override">
            {[null, ...overrides].map((override) => (
              <button key={override ?? 'automatic'} type="button" aria-pressed={flags.subtitleOverride === override}
                disabled={saving} onClick={() => void save({ subtitleOverride: override })}>
                {override ? labels[override] : 'Automatic'}
              </button>
            ))}
          </div>
          <label className="watched"><input type="checkbox" checked={flags.watched} disabled={saving}
            onChange={(event) => void save({ watched: event.currentTarget.checked })} /> Watched</label>
          <p role="status" className="muted text-sm">{message}</p>
        </section>
        {frames}
      </aside>
      {upNext}
    </div>
  );
}
