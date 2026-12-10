'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function RenameForm({ id, filename }: { id: string; filename: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState(filename);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function rename(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`/api/videos/${id}/rename`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename: draft }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not rename the file');
      setDraft(result.filename);
      setMessage('Filename saved');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not rename the file');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="rename-form" onSubmit={rename}>
      <label>Filename<input required value={draft} onChange={(event) => setDraft(event.currentTarget.value)} disabled={busy} /></label>
      <button type="submit" disabled={busy || draft === filename}>Rename file</button>
      <span role="status" className="muted text-sm">{message}</span>
    </form>
  );
}
