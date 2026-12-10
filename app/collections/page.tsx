import Link from 'next/link';
import { listCollections } from '@/lib/db';
import MutationForm from '../mutation-form';

export const dynamic = 'force-dynamic';

export default function Collections() {
  const collections = listCollections();
  return (
    <main className="shell content">
      <div className="title-row"><h1>Collections</h1></div>
      <MutationForm url="/api/collections" method="POST" fields={['name']} className="inline-controls">
        <label>New collection<input name="name" maxLength={100} required /></label>
        <button className="primary" type="submit">Create</button>
      </MutationForm>
      {collections.length === 0 ? <p className="empty library-section">No collections yet.</p> : (
        <ul className="collection-list library-section">
          {collections.map(({ id, name, count }) => (
            <li key={id}>
              <Link href={`/collections/${id}`} className="nav-link">{name}</Link>
              <span className="muted">{count} {count === 1 ? 'video' : 'videos'}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
