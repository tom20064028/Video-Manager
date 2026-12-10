'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Override } from '@/lib/model';

export default function ReviewActions({ id }: { id: string }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  async function mark(subtitleOverride: Override) {
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/videos/${id}/flag`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subtitleOverride }),
      });
      if (!response.ok) throw new Error((await response.json()).error ?? 'Could not save subtitle status');
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save subtitle status');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="review-actions">
      <button className="primary" disabled={pending || saving} onClick={() => void mark('subtitled')}>Has subtitles</button>
      <button disabled={pending || saving} onClick={() => void mark('no-subtitles')}>No subtitles</button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
