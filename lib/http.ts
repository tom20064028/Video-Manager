export type VideoContext = { params: Promise<{ id: string }> };

export function problem(message: string, status = 404) {
  return Response.json({ error: message }, { status });
}
