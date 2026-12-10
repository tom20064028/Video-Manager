import { setCollectionMembership } from '@/lib/db';
import { jsonObject, problem, type VideoContext } from '@/lib/http';

async function update(request: Request, { params }: VideoContext, included: boolean) {
  const videoId = (await jsonObject(request))?.videoId;
  if (typeof videoId !== 'string' || !videoId) return problem('Provide a videoId', 400);
  return setCollectionMembership((await params).id, videoId, included)
    ? new Response(null, { status: 204 })
    : problem('Collection or video not found');
}

export function POST(request: Request, context: VideoContext) {
  return update(request, context, true);
}

export function DELETE(request: Request, context: VideoContext) {
  return update(request, context, false);
}
