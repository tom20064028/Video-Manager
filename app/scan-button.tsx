'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ScanButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function scan() {
    setBusy(true);
    setMessage('Scanning library…');
    try {
      const response = await fetch('/api/scan', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Scan failed');
      const failures = result.errors.length ? ` · ${result.errors.length} failed (${result.errors[0].relativePath})` : '';
      setMessage(`${result.scanned} found · ${result.added} added · ${result.updated} updated · ${result.removed} removed${failures}`);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Scan failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="scan-action">
      <button className="primary" onClick={scan} disabled={busy}>{busy ? 'Scanning…' : 'Scan library'}</button>
      {message && <p role="status" className="muted text-sm">{message}</p>}
    </div>
  );
}
