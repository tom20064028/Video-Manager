'use client';

import { useState, type FormEvent } from 'react';
import type { Video } from '@/lib/model';

type Details = Pick<Video, 'tags' | 'rating' | 'notes'>;

export default function VideoDetails({ id, tags, rating, notes }: Details & { id: string }) {
  const [details, setDetails] = useState({ tags, rating, notes });
  const [tagInput, setTagInput] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  async function save(patch: Partial<Details>) {
    setPending(true);
    setMessage('');
    try {
      const response = await fetch(`/api/videos/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not save details');
      setDetails((current) => ({
        tags: patch.tags === undefined ? current.tags : result.tags,
        rating: patch.rating === undefined ? current.rating : result.rating,
        notes: patch.notes === undefined ? current.notes : result.notes,
      }));
      setMessage('Saved');
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save details');
      return false;
    } finally {
      setPending(false);
    }
  }

  async function addTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const tag = tagInput.trim();
    if (tag && await save({ tags: [...new Set([...details.tags, tag])] })) setTagInput('');
  }

  return (
    <section className="library-section video-details" aria-label="Video details">
      <h2>Tags</h2>
      {details.tags.length > 0 && (
        <ul className="status-list">
          {details.tags.map((tag) => (
            <li key={tag}>
              <button type="button" className="badge" disabled={pending} aria-label={`Remove tag ${tag}`}
                onClick={() => void save({ tags: details.tags.filter((item) => item !== tag) })}>{tag} ×</button>
            </li>
          ))}
        </ul>
      )}
      <form className="inline-controls" onSubmit={addTag}>
        <label>New tag<input value={tagInput} onChange={(event) => setTagInput(event.target.value)} maxLength={80} required /></label>
        <button type="submit" disabled={pending}>Add tag</button>
      </form>
      <form className="review-form" onSubmit={(event) => {
        event.preventDefault();
        void save({ rating: details.rating, notes: details.notes });
      }}>
        <label>Star rating<select value={details.rating ?? ''} onChange={(event) => {
          const value = event.target.value;
          setDetails((current) => ({ ...current, rating: value ? Number(value) : null }));
        }}>
          <option value="">Unrated</option>
          {[1, 2, 3, 4, 5].map((stars) => <option key={stars} value={stars}>{'★'.repeat(stars)} ({stars}/5)</option>)}
        </select></label>
        <label>Notes<textarea maxLength={500} value={details.notes} onChange={(event) => {
          const notes = event.target.value;
          setDetails((current) => ({ ...current, notes }));
        }} /></label>
        <button type="submit" disabled={pending}>Save rating and notes</button>
      </form>
      <p role="status" className="muted text-sm">{message}</p>
    </section>
  );
}
