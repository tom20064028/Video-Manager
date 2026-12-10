'use client';

import { useState, type ChangeEvent } from 'react';
import { labels, statuses } from '@/lib/model';

type FilterName = 'q' | 'folder' | 'subtitle' | 'watched' | 'sort' | 'order';

export default function LibraryFilters({ query, folders }: { query: string; folders: string[] }) {
  const [draft, setDraft] = useState<{ query: string; edits: Partial<Record<FilterName, string>> }>({ query, edits: {} });
  if (draft.query !== query) setDraft({ query, edits: {} });
  const params = new URLSearchParams(query);

  function field(name: FilterName, fallback = '') {
    return {
      name,
      value: (draft.query === query ? draft.edits[name] : undefined) ?? params.get(name) ?? fallback,
      onChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
        const { value } = event.currentTarget;
        setDraft((current) => ({ query, edits: { ...current.edits, [name]: value } }));
      },
    };
  }

  return (
    <form action="/" className="filters">
      <label className="search">Search<input type="search" placeholder="Search by filename" {...field('q')} /></label>
      <label>Folder<select {...field('folder')}>
        <option value="">All folders</option>
        {folders.map((folder) => <option key={folder} value={folder || '~root'}>{folder || 'Library root'}</option>)}
      </select></label>
      <label>Subtitles<select {...field('subtitle')}>
        <option value="">All statuses</option>
        {statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
      </select></label>
      <label>Watched<select {...field('watched')}>
        <option value="">All videos</option><option value="true">Watched</option><option value="false">Unwatched</option>
      </select></label>
      <label>Sort by<select {...field('sort', 'filename')}>
        <option value="filename">Filename</option><option value="duration">Duration</option>
        <option value="size">Size</option><option value="modified">Modified time</option>
      </select></label>
      <label>Order<select {...field('order', 'asc')}>
        <option value="asc">Ascending</option><option value="desc">Descending</option>
      </select></label>
      <button type="submit">Apply</button>
    </form>
  );
}
