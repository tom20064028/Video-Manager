import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCollection, listCollections, listVideos } from '@/lib/db';
import MutationForm from '../../mutation-form';
import VideoGrid from '../../video-grid';

export const dynamic = 'force-dynamic';

export default async function Collection({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const [{ id }, { page: requestedPage }] = await Promise.all([params, searchParams]);
  const collection = getCollection(id);
  if (!collection) notFound();
  const { items, page, pages, total } = listVideos(new URLSearchParams({ page: requestedPage ?? '' }), id);
  const endpoint = '/api/collections/' + id;
  return (
    <main className="shell content">
      <Link href="/collections" className="back-link">← Back to collections</Link>
      <div className="title-row"><h1>{collection.name}</h1></div>
      <div className="inline-controls">
        <MutationForm key={collection.name} url={endpoint} method="PATCH" fields={['name']} className="inline-controls">
          <label>Collection name<input name="name" defaultValue={collection.name} required maxLength={100} /></label>
          <button type="submit">Rename</button>
        </MutationForm>
        <MutationForm url={endpoint} method="DELETE" redirectTo="/collections"
          confirmMessage={`Delete “${collection.name}”?`}>
          <button type="submit">Delete collection</button>
        </MutationForm>
      </div>
      <p className="results">{total} {total === 1 ? 'video' : 'videos'}</p>
      {items.length ? <VideoGrid items={items} collections={listCollections()} /> : <p className="empty">Add videos from the library or a video page.</p>}
      {pages > 1 && (
        <nav className="pager" aria-label="Collection pages">
          {page > 1 && <Link href={`?page=${page - 1}`}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={`?page=${page + 1}`}>Next</Link>}
        </nav>
      )}
    </main>
  );
}
