'use client';

import { useState, type ChangeEvent } from 'react';

type FilterName = 'folder' | 'tag' | 'watched' | 'sort' | 'order';

export default function LibraryFilters({ query, folders, tags }: { query: string; folders: string[]; tags: string[] }) {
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
      <input type="hidden" name="q" value={params.get('q') ?? ''} />
      <input type="hidden" name="subtitle" value={params.get('subtitle') ?? ''} />
      <label>Folder<select {...field('folder')}>
        <option value="">All folders</option>
        {folders.map((folder) => <option key={folder} value={folder || '~root'}>{folder || 'Library root'}</option>)}
      </select></label>
      <label>Watched<select {...field('watched')}>
        <option value="">All videos</option><option value="true">Watched</option><option value="false">Unwatched</option>
      </select></label>
      <label>Tag<select {...field('tag')}>
        <option value="">All tags</option>
        {tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}
      </select></label>
      <label>Sort by<select {...field('sort', 'filename')}>
        <option value="filename">Filename</option><option value="duration">Duration</option>
        <option value="size">Size</option><option value="rating">Rating</option><option value="modified">Modified time</option>
      </select></label>
      <label>Order<select {...field('order', 'asc')}>
        <option value="asc">Ascending</option><option value="desc">Descending</option>
      </select></label>
      <button type="submit">Apply</button>
    </form>
  );
}
