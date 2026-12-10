import { getVideo, saveVideoDetails } from '@/lib/db';
import { jsonObject, problem, type VideoContext } from '@/lib/http';

export async function GET(_: Request, { params }: VideoContext) {
  const video = getVideo((await params).id);
  return video ? Response.json(video) : problem('Video not found');
}

export async function PATCH(request: Request, { params }: VideoContext) {
  const body = await jsonObject(request);
  if (!body) return problem('Provide video details as JSON', 400);
  const { tags, rating, notes } = body;
  if (tags !== undefined && (!Array.isArray(tags) || tags.length > 50
    || tags.some((tag) => typeof tag !== 'string' || !tag.trim() || tag.trim().length > 80))) {
    return problem('Provide up to 50 tags of 1–80 characters each', 400);
  }
  if (rating !== undefined && rating !== null
    && (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return problem('Rating must be a whole number from 1 to 5 or null', 400);
  }
  if (notes !== undefined && (typeof notes !== 'string' || notes.length > 500)) {
    return problem('Notes must be at most 500 characters', 400);
  }

  const video = saveVideoDetails((await params).id, {
    tags: Array.isArray(tags) ? [...new Set(tags.map((tag: string) => tag.trim()))] : undefined,
    rating,
    notes,
  });
  return video ? Response.json(video) : problem('Video not found');
}
