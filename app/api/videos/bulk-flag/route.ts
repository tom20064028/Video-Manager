import { saveBulkFlags } from '@/lib/db';
import { parseFlags } from '@/lib/flag-input';
import { problem } from '@/lib/http';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const flags = parseFlags(body);
  if (!flags) return problem('Supply a valid watched flag or subtitle override', 400);
  const { ids } = body;
  if (!Array.isArray(ids) || !ids.length || ids.length > 1000 ||
      ids.some((id) => typeof id !== 'string' || !id || id.length > 128)) {
    return problem('Supply between 1 and 1000 video IDs', 400);
  }
  const updated = saveBulkFlags([...new Set<string>(ids)], flags.watched, flags.subtitleOverride);
  return updated === null ? problem('One or more videos were not found') : Response.json({ updated });
}
