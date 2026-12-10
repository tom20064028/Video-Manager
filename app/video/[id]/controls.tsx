'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { labels, overrides, type Override, type Video } from '@/lib/model';

type Props = Pick<Video, 'id' | 'sidecar' | 'detectedStatus' | 'subtitleOverride'> & {
  heading: React.ReactNode;
  frames: React.ReactNode;
  upNext: React.ReactNode;
};

export default function Controls({ id, sidecar, detectedStatus, subtitleOverride, heading, frames, upNext }: Props) {
  const router = useRouter();
  const player = useRef<HTMLVideoElement>(null);
  const [override, setOverride] = useState(subtitleOverride);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function save(subtitleOverride: Override | null) {
    const previous = override;
    setOverride(subtitleOverride);
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch(`/api/videos/${id}/flag`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subtitleOverride }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not save subtitle status');
      setOverride(result.subtitleOverride);
      setMessage('Subtitle status saved');
      router.refresh();
    } catch (error) {
      setOverride(previous);
      setMessage(error instanceof Error ? error.message : 'Could not save subtitle status');
    } finally {
      setSaving(false);
    }
  }

  const status = override ?? detectedStatus;

  return (
    <div className="player-layout">
      <div className="playback">
        <video ref={player} controls muted playsInline preload="metadata" src={`/api/stream/${id}`}>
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
            {[null, ...overrides].map((option) => (
              <button key={option ?? 'automatic'} type="button" aria-pressed={override === option}
                disabled={saving} onClick={() => void save(option)}>
                {option ? labels[option] : 'Automatic'}
              </button>
            ))}
          </div>
          <p role="status" className="muted text-sm">{message}</p>
        </section>
        {frames}
      </aside>
      {upNext}
    </div>
  );
}
