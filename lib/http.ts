export type VideoContext = { params: Promise<{ id: string }> };

export function problem(message: string, status = 404) {
  return Response.json({ error: message }, { status });
}

export async function jsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const body: unknown = await request.json().catch(() => null);
  return body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : null;
}

export async function collectionName(request: Request) {
  const body = await jsonObject(request);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  return name.length <= 100 ? name : '';
}
