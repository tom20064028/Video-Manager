import Link from 'next/link';
import MutationForm from './mutation-form';

export default function CollectionPicker({ videoId, collections, included }: {
  videoId: string;
  collections: { id: string; name: string }[];
  included: string[];
}) {
  return (
    <details className="collection-picker">
      <summary>Collections{included.length ? ` (${included.length})` : ''}</summary>
      {collections.length === 0 ? <Link href="/collections">Create a collection</Link> : (
        <ul>
          {collections.map(({ id, name }) => {
            const member = included.includes(id);
            return (
              <li key={id}>
                <MutationForm url={`/api/collections/${id}/videos`} method={member ? 'DELETE' : 'POST'} payload={{ videoId }}>
                  <button type="submit" aria-label={`${member ? 'Remove from' : 'Add to'} ${name}`}>
                    {member ? '−' : '+'} {name}
                  </button>
                </MutationForm>
              </li>
            );
          })}
        </ul>
      )}
    </details>
  );
}
