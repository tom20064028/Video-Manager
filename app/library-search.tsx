'use client';

import { useState } from 'react';

export default function LibrarySearch({ query }: { query: string }) {
  const params = new URLSearchParams(query);
  const applied = params.get('q') ?? '';
  const [draft, setDraft] = useState({ query, value: applied });
  if (draft.query !== query) setDraft({ query, value: applied });

  return (
    <form action="/" role="search" className="search-form">
      {[...params].filter(([name]) => !['q', 'page', 'view'].includes(name)).map(([name, value]) => (
        <input type="hidden" key={name} name={name} value={value} />
      ))}
      <input className="search-pill" type="search" name="q" aria-label="Search by filename"
        placeholder="Search by filename" value={draft.query === query ? draft.value : applied}
        onChange={(event) => setDraft({ query, value: event.currentTarget.value })} />
      <button type="submit">Search</button>
    </form>
  );
}
