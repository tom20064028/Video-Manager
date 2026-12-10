import { allVideos, createCollection, db, listCollections, saveFlags, saveVideoDetails, videoCollectionIds } from './db';
import { libraryFile, libraryRoot } from './files';
import { overrides, type Override } from './model';

type ManualData = {
  watched?: boolean;
  subtitleOverride?: Override | null;
  rating?: number | null;
  tags?: string[];
  collections?: string[];
};

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isStringList(value: unknown, maxLength: number): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' && item.trim() && item.length <= maxLength);
}

export function parseBackup(value: unknown): Map<string, ManualData> | null {
  if (!isObject(value) || value.version !== 1 || !isObject(value.videos)) return null;
  const entries = new Map<string, ManualData>();
  for (const [relativePath, data] of Object.entries(value.videos)) {
    if (!isObject(data)) return null;
    const { watched, subtitleOverride, rating, tags, collections } = data;
    if (watched !== undefined && typeof watched !== 'boolean') return null;
    if (subtitleOverride !== undefined && subtitleOverride !== null && !overrides.includes(subtitleOverride as Override)) return null;
    if (rating !== undefined && rating !== null && (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5)) return null;
    if (tags !== undefined && (!isStringList(tags, 80) || tags.length > 50)) return null;
    if (collections !== undefined && !isStringList(collections, 100)) return null;
    entries.set(relativePath, { watched, subtitleOverride: subtitleOverride as ManualData['subtitleOverride'], rating, tags, collections });
  }
  return entries;
}

export function exportBackup() {
  const videos = allVideos();
  const names = new Map(listCollections().map(({ id, name }) => [id, name]));
  const memberships = videoCollectionIds(videos.map(({ id }) => id));
  return {
    version: 1,
    videos: Object.fromEntries(videos.map(({ id, relativePath, watched, subtitleOverride, rating, tags }) => [
      relativePath, {
        watched, subtitleOverride, rating, tags,
        collections: (memberships.get(id) ?? []).flatMap((collectionId) => {
          const name = names.get(collectionId);
          return name === undefined ? [] : [name];
        }).sort(),
      },
    ])),
  };
}

export async function restoreBackup(entries: Map<string, ManualData>) {
  const database = db();
  const find = database.prepare('SELECT id FROM videos WHERE root = ? AND relativePath = ?');
  const present: [string, ManualData][] = [];
  for (const [relativePath, data] of entries) {
    if (find.get(libraryRoot, relativePath) && await libraryFile(relativePath)) present.push([relativePath, data]);
  }

  const removeMemberships = database.prepare('DELETE FROM collection_videos WHERE videoId = ?');
  const addMembership = database.prepare('INSERT OR IGNORE INTO collection_videos (collectionId, videoId) VALUES (?, ?)');
  let restored = 0;
  database.exec('BEGIN IMMEDIATE');
  try {
    const ids = new Map(listCollections().map(({ id, name }) => [name, id]));
    for (const [relativePath, data] of present) {
      const row = find.get(libraryRoot, relativePath);
      if (!row) continue;
      const id = String(row.id);
      saveFlags(id, data.watched, data.subtitleOverride);
      saveVideoDetails(id, { rating: data.rating, tags: data.tags?.map((tag) => tag.trim()) });
      if (data.collections) {
        removeMemberships.run(id);
        for (const label of new Set(data.collections.map((name) => name.trim()))) {
          const collectionId = ids.get(label) ?? createCollection(label)?.id;
          if (!collectionId) throw new Error('Collection could not be restored');
          ids.set(label, collectionId);
          addMembership.run(collectionId, id);
        }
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
