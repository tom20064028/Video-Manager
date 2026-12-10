'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent } from 'react';

export default function BackupControls() {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/restore.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: file,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Restore failed');
      setMessage(`${result.restored} restored · ${result.skipped} skipped`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Restore failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="scan-action">
      <div className="flex gap-2">
        <a className="button-link" href="/api/backup.json" download>Backup</a>
        <button onClick={() => picker.current?.click()} disabled={busy}>{busy ? 'Restoring…' : 'Restore'}</button>
        <input ref={picker} type="file" accept=".json,application/json" aria-label="Backup file" hidden onChange={restore} />
      </div>
      {message && <p role="status" className="muted text-sm">{message}</p>}
    </div>
  );
}
