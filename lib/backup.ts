import { db } from './db';
import { libraryFile, libraryRoot } from './files';
import { overrides, type Override } from './model';

type Annotations = {
  rating?: number | null;
  notes?: string;
  tags?: string[];
  collections?: string[];
};
type ManualData = Annotations & { watched?: boolean; subtitleOverride?: Override | null };

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function parseBackup(value: unknown): Map<string, ManualData> | null {
  if (!isObject(value) || value.version !== 1 || !isObject(value.videos)) return null;
  const entries = new Map<string, ManualData>();
  for (const [relativePath, data] of Object.entries(value.videos)) {
    if (!isObject(data)) return null;
    const { watched, subtitleOverride, rating, notes, tags, collections } = data;
    if (watched !== undefined && typeof watched !== 'boolean') return null;
    if (subtitleOverride !== undefined && subtitleOverride !== null && !overrides.includes(subtitleOverride as Override)) return null;
    if (rating !== undefined && rating !== null && (typeof rating !== 'number' || !Number.isFinite(rating))) return null;
    if (notes !== undefined && typeof notes !== 'string') return null;
    if (tags !== undefined && !isStringList(tags)) return null;
    if (collections !== undefined && !isStringList(collections)) return null;
    const fields: ManualData = { watched, subtitleOverride: subtitleOverride as ManualData['subtitleOverride'], rating, notes, tags, collections };
    entries.set(relativePath, Object.fromEntries(Object.entries(fields).filter(([, field]) => field !== undefined)));
  }
  return entries;
}

export function exportBackup() {
  const rows = db().prepare(`SELECT relativePath, watched, subtitleOverride, data
    FROM videos LEFT JOIN video_annotations USING (id) WHERE root = ? ORDER BY relativePath`).all(libraryRoot);
  return {
    version: 1,
    videos: Object.fromEntries(rows.map((row) => [
      String(row.relativePath),
      { ...JSON.parse(String(row.data ?? '{}')), watched: Boolean(row.watched), subtitleOverride: row.subtitleOverride },
    ])),
  };
}

export async function restoreBackup(entries: Map<string, ManualData>) {
  const database = db();
  const find = database.prepare('SELECT id FROM videos WHERE root = ? AND relativePath = ?');
  const present = new Map<string, ManualData>();
  for (const [relativePath, data] of entries) {
    if (find.get(libraryRoot, relativePath) && await libraryFile(relativePath)) present.set(relativePath, data);
  }

  const updateFlags = database.prepare(`UPDATE videos SET watched = coalesce(?, watched),
    subtitleOverride = CASE WHEN ? THEN ? ELSE subtitleOverride END WHERE id = ?`);
  const readAnnotations = database.prepare('SELECT data FROM video_annotations WHERE id = ?');
  const saveAnnotations = database.prepare(`INSERT INTO video_annotations (id, data) VALUES (?, ?)
    ON CONFLICT (id) DO UPDATE SET data = excluded.data`);
  let restored = 0;
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const [relativePath, { watched, subtitleOverride, ...annotations }] of present) {
      const row = find.get(libraryRoot, relativePath);
      if (!row) continue;
      const id = String(row.id);
      updateFlags.run(watched === undefined ? null : Number(watched), Number(subtitleOverride !== undefined), subtitleOverride ?? null, id);
      if (Object.keys(annotations).length) {
        const previous = JSON.parse(String(readAnnotations.get(id)?.data ?? '{}'));
        saveAnnotations.run(id, JSON.stringify({ ...previous, ...annotations }));
      }
      restored++;
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
  return { restored, skipped: entries.size - restored };
}
