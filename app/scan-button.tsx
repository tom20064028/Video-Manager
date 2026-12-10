'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Report = { added: string[]; changed: string[]; removed: string[] };

export default function ScanButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [report, setReport] = useState<Report | null>(null);

  async function scan() {
    setBusy(true);
    setReport(null);
    setMessage('Discovering video files…');
    const reads = new AbortController();
    async function updateProgress() {
      try {
        const response = await fetch('/api/scan?progress', { cache: 'no-store', signal: reads.signal });
        if (!response.ok) return;
        const progress = await response.json();
        if (!reads.signal.aborted && progress.phase === 'scanning') {
          setMessage(`Scanning ${progress.processed} / ${progress.total} files…`);
        }
      } catch {
        // The scan request supplies its own result even if a progress read fails.
      }
    }
    const timer = window.setInterval(updateProgress, 300);
    try {
      const response = await fetch('/api/scan', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Scan failed');
      const failures = result.errors.length ? ` · ${result.errors.length} failed (${result.errors[0].relativePath})` : '';
      setMessage(`${result.scanned} found${failures}`);
      setReport(result.report);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Scan failed');
    } finally {
      window.clearInterval(timer);
      reads.abort();
      setBusy(false);
    }
  }

  return (
    <div className="scan-action">
      <button className="primary" onClick={scan} disabled={busy}>{busy ? 'Scanning…' : 'Scan library'}</button>
      {message && <p role="status" className="muted text-sm">{message}</p>}
      {report && (
        <div aria-label="Scan report" className="scan-report">
          {([{ label: 'Added', files: report.added }, { label: 'Changed', files: report.changed },
            { label: 'Removed', files: report.removed }]).map(({ label, files }) => (
            <details key={label}>
              <summary>{label} ({files.length})</summary>
              {files.length ? <ul>{files.map((file) => <li key={file}>{file}</li>)}</ul> : <p>No files</p>}
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
