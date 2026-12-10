import { createCollection, listCollections } from '@/lib/db';
import { collectionName, problem } from '@/lib/http';

export function GET() {
  return Response.json(listCollections());
}

export async function POST(request: Request) {
  const name = await collectionName(request);
  if (!name) return problem('Enter a collection name of 1–100 characters', 400);
  const collection = createCollection(name);
  return collection ? Response.json(collection, { status: 201 }) : problem('Collection name already exists', 409);
}
