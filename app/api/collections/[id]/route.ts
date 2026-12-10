import { deleteCollection, getCollection, renameCollection } from '@/lib/db';
import { collectionName, problem, type VideoContext } from '@/lib/http';

export async function PATCH(request: Request, { params }: VideoContext) {
  const { id } = await params;
  const name = await collectionName(request);
  if (!name) return problem('Enter a collection name of 1–100 characters', 400);
  if (!getCollection(id)) return problem('Collection not found');
  return renameCollection(id, name) ? Response.json({ id, name }) : problem('Collection name already exists', 409);
}

export async function DELETE(_: Request, { params }: VideoContext) {
  return deleteCollection((await params).id) ? new Response(null, { status: 204 }) : problem('Collection not found');
}
