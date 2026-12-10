import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { dataDir, libraryRoot } from './files';
import { groupDuplicates, type DuplicateMember } from './duplicates';
import { statuses, type Override, type Video } from './model';

type VideoRow = Omit<Video, 'evidence' | 'watched' | 'subtitleStatus' | 'tags'> & { evidence: string; watched: number; tags: string };
export type ScanVideo = Omit<Video, 'watched' | 'subtitleOverride' | 'subtitleStatus' | 'lastPosition' | 'firstSeen' | 'tags' | 'rating'>;
let instance: DatabaseSync;

export function db() {
  if (instance) return instance;
  mkdirSync(dataDir, { recursive: true });
  const connection = new DatabaseSync(path.join(dataDir, 'library.sqlite'));
  connection.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY, root TEXT NOT NULL, relativePath TEXT NOT NULL,
      filename TEXT NOT NULL, folder TEXT NOT NULL, size INTEGER NOT NULL,
      duration REAL NOT NULL, width INTEGER, height INTEGER, videoCodec TEXT,
      audioCodec TEXT, modified REAL NOT NULL, detectedStatus TEXT NOT NULL,
      evidence TEXT NOT NULL, sidecar TEXT, watched INTEGER NOT NULL DEFAULT 0,
      subtitleOverride TEXT, fileHash TEXT, lastPosition REAL
    );
    CREATE INDEX IF NOT EXISTS videos_root ON videos(root);
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY, root TEXT NOT NULL, name TEXT NOT NULL,
      UNIQUE (root, name)
    );
    CREATE TABLE IF NOT EXISTS collection_videos (
      collectionId TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      videoId TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      PRIMARY KEY (collectionId, videoId)
    );
    CREATE INDEX IF NOT EXISTS collection_videos_video ON collection_videos(videoId);
  `);
  connection.exec('BEGIN IMMEDIATE');
  try {
    const columns = new Set(connection.prepare('PRAGMA table_info(videos)').all().map((row) => row.name));
    if (!columns.has('fileHash')) connection.exec('ALTER TABLE videos ADD COLUMN fileHash TEXT');
    if (!columns.has('lastPosition')) connection.exec('ALTER TABLE videos ADD COLUMN lastPosition REAL');
    if (!columns.has('firstSeen')) connection.exec('ALTER TABLE videos ADD COLUMN firstSeen INTEGER');
    if (!columns.has('tags')) connection.exec("ALTER TABLE videos ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'");
    if (!columns.has('rating')) connection.exec('ALTER TABLE videos ADD COLUMN rating INTEGER CHECK (rating BETWEEN 1 AND 5)');
    connection.exec('CREATE INDEX IF NOT EXISTS videos_recent ON videos(root, firstSeen DESC, id)');
    connection.exec('CREATE UNIQUE INDEX IF NOT EXISTS videos_path ON videos(root, relativePath)');
    connection.exec('COMMIT');
  } catch (error) {
    connection.exec('ROLLBACK');
    connection.close();
    throw error;
  }
  instance = connection;
  return connection;
}

function decode(row: VideoRow): Video {
  return {
    ...row,
    evidence: JSON.parse(row.evidence),
    tags: JSON.parse(row.tags),
    watched: Boolean(row.watched),
    subtitleStatus: row.subtitleOverride ?? row.detectedStatus,
  };
}

export function getVideo(id: string) {
  const row = db().prepare('SELECT * FROM videos WHERE root = ? AND id = ?').get(libraryRoot, id);
  return row ? decode(row as unknown as VideoRow) : null;
}

export function saveFlags(id: string, watched?: boolean, override?: Override | null) {
  db().prepare(`UPDATE videos SET watched = coalesce(?, watched),
    subtitleOverride = CASE WHEN ? THEN ? ELSE subtitleOverride END
    WHERE root = ? AND id = ?`).run(watched === undefined ? null : Number(watched), Number(override !== undefined), override ?? null, libraryRoot, id);
  return getVideo(id);
}

export function scanIndex() {
  const rows = db().prepare('SELECT * FROM videos WHERE root = ?').all(libraryRoot);
  return new Map(rows.map((row) => [String(row.relativePath), decode(row as unknown as VideoRow)]));
}

export function saveScan(videos: ScanVideo[], removed: string[]) {
  const database = db();
  const upsert = database.prepare(`
    INSERT INTO videos (id, root, relativePath, filename, folder, size, duration,
      width, height, videoCodec, audioCodec, modified, detectedStatus, evidence, sidecar, fileHash, firstSeen)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET size = excluded.size, duration = excluded.duration,
      width = excluded.width, height = excluded.height, videoCodec = excluded.videoCodec,
      audioCodec = excluded.audioCodec, modified = excluded.modified,
      detectedStatus = excluded.detectedStatus, evidence = excluded.evidence, sidecar = excluded.sidecar, fileHash = excluded.fileHash,
      firstSeen = coalesce(videos.firstSeen, excluded.firstSeen)
  `);
  const firstSeen = Date.now();
  const remove = database.prepare('DELETE FROM videos WHERE root = ? AND id = ?');
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const v of videos) {
      upsert.run(v.id, libraryRoot, v.relativePath, v.filename, v.folder, v.size, v.duration,
        v.width, v.height, v.videoCodec, v.audioCodec, v.modified, v.detectedStatus, JSON.stringify(v.evidence), v.sidecar, v.fileHash, firstSeen);
    }
    for (const id of removed) remove.run(libraryRoot, id);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function listVideos(params: URLSearchParams, options: { relatedTo?: Pick<Video, 'id' | 'folder'>; collectionId?: string } = {}) {
  const { relatedTo, collectionId } = options;
  const filters = ['root = ?'];
  const values: SQLInputValue[] = [libraryRoot];
  if (relatedTo) {
    filters.push('id != ? AND folder = ?');
    values.push(relatedTo.id, relatedTo.folder);
  }
  if (collectionId) {
    filters.push('id IN (SELECT videoId FROM collection_videos WHERE collectionId = ?)');
    values.push(collectionId);
  }
  const tag = params.get('tag');
  if (tag) {
    filters.push('EXISTS (SELECT 1 FROM json_each(videos.tags) WHERE value = ?)');
    values.push(tag);
  }
  const q = params.get('q')?.trim();
  if (q) {
    filters.push('instr(lower(filename), lower(?)) > 0');
    values.push(q);
  }
  const folder = params.get('folder');
  if (folder) {
    filters.push('folder = ?');
    values.push(folder === '~root' ? '' : folder);
  }
  const subtitle = params.get('subtitle');
  if (subtitle === 'without-subtitles') {
    filters.push("coalesce(subtitleOverride, detectedStatus) IN ('none', 'no-subtitles')");
  } else if (subtitle) {
    filters.push('coalesce(subtitleOverride, detectedStatus) = ?');
    values.push(subtitle);
  }
  const watched = params.get('watched');
  if (watched === 'true' || watched === 'false') {
    filters.push('watched = ?');
    values.push(Number(watched === 'true'));
  }
  const requestedSort = params.get('sort');
  const sort = requestedSort === 'rating' ? 'rating' : requestedSort === 'modifiedTime' ? 'modified'
    : requestedSort === 'duration' || requestedSort === 'size' || requestedSort === 'modified' ? requestedSort
    : 'filename COLLATE NOCASE';
  const order = params.get('order') === 'desc' ? 'DESC' : 'ASC';
  const where = filters.join(' AND ');
  const total = Number(db().prepare('SELECT count(*) AS total FROM videos WHERE ' + where).get(...values)?.total);
  const pageSize = relatedTo ? 6 : 50;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const requestedPage = Number(params.get('page'));
  const page = Number.isSafeInteger(requestedPage) ? Math.min(Math.max(1, requestedPage), pages) : 1;
  const items = db().prepare(`SELECT * FROM videos WHERE ${where} ORDER BY ${sort} ${order} NULLS LAST, id LIMIT ? OFFSET ?`)
    .all(...values, pageSize, (page - 1) * pageSize).map((row) => decode(row as unknown as VideoRow));
  return { items, total, page, pageSize, pages };
}

export function getStats() {
  const totals = db().prepare(`SELECT count(*) AS totalVideos, coalesce(sum(size), 0) AS totalSize,
    coalesce(sum(duration), 0) AS totalDuration, coalesce(sum(watched), 0) AS totalWatched FROM videos WHERE root = ?`).get(libraryRoot);
  const counts = Object.fromEntries(statuses.map((status) => [status, 0]));
  const groups = db().prepare(`SELECT coalesce(subtitleOverride, detectedStatus) AS status, count(*) AS count
    FROM videos WHERE root = ? GROUP BY status`).all(libraryRoot);
  for (const group of groups) counts[String(group.status)] = Number(group.count);
  const folderCounts = db().prepare('SELECT folder, count(*) AS count FROM videos WHERE root = ? GROUP BY folder ORDER BY folder COLLATE NOCASE')
    .all(libraryRoot).map((row) => ({ folder: String(row.folder), count: Number(row.count) }));
  return {
    totalVideos: Number(totals?.totalVideos),
    totalSize: Number(totals?.totalSize),
    totalDuration: Number(totals?.totalDuration),
    counts,
    watchedVideos: Number(totals?.totalWatched),
    totalWatched: Number(totals?.totalWatched),
    totalNeedsVisualCheck: counts['needs-visual-check'],
    duplicateGroups: duplicateGroups().length,
    folders: folderCounts.map(({ folder }) => folder),
    folderCounts,
  };
}

export function duplicateGroups() {
  const rows = db().prepare(`SELECT id, relativePath, size, duration, fileHash,
    coalesce(subtitleOverride, detectedStatus) AS subtitleStatus FROM videos
    WHERE root = ? ORDER BY relativePath COLLATE NOCASE, id`).all(libraryRoot);
  return groupDuplicates(rows as unknown as DuplicateMember[]);
}

export function allVideos() {
  return db().prepare('SELECT * FROM videos WHERE root = ? ORDER BY relativePath COLLATE NOCASE, id')
    .all(libraryRoot).map((row) => decode(row as unknown as VideoRow));
}

export function savePosition(id: string, position: number) {
  const row = db().prepare(`UPDATE videos SET lastPosition = CASE WHEN duration > 0 THEN min(duration, ?) ELSE ? END
    WHERE root = ? AND id = ? RETURNING lastPosition`).get(position, position, libraryRoot, id);
  return row ? Number(row.lastPosition) : null;
}

export function saveBulkFlags(ids: string[], watched?: boolean, override?: Override | null) {
  const database = db();
  const placeholders = ids.map(() => '?').join(', ');
  database.exec('BEGIN IMMEDIATE');
  try {
    const { changes } = database.prepare(`UPDATE videos SET watched = coalesce(?, watched),
      subtitleOverride = CASE WHEN ? THEN ? ELSE subtitleOverride END WHERE root = ? AND id IN (${placeholders})`)
      .run(watched === undefined ? null : Number(watched), Number(override !== undefined), override ?? null, libraryRoot, ...ids);
    if (Number(changes) !== ids.length) {
      database.exec('ROLLBACK');
      return null;
    }
    database.exec('COMMIT');
    return Number(changes);
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function listTags() {
  return db().prepare(`SELECT DISTINCT value FROM videos, json_each(videos.tags)
    WHERE videos.root = ? ORDER BY value COLLATE NOCASE`).all(libraryRoot).map((row) => String(row.value));
}

export function saveVideoDetails(id: string, details: { tags?: string[]; rating?: number | null }) {
  db().prepare(`UPDATE videos SET tags = coalesce(?, tags),
    rating = CASE WHEN ? THEN ? ELSE rating END
    WHERE root = ? AND id = ?`).run(details.tags ? JSON.stringify(details.tags) : null,
    Number(details.rating !== undefined), details.rating ?? null, libraryRoot, id);
  return getVideo(id);
}

export function recentlyAdded() {
  return db().prepare(`SELECT * FROM videos WHERE root = ? AND firstSeen IS NOT NULL
    ORDER BY firstSeen DESC, id LIMIT 10`).all(libraryRoot).map((row) => decode(row as unknown as VideoRow));
}

export function randomUnwatched(folder: string | null) {
  const where = folder ? ' AND folder = ?' : '';
  const values = folder ? [libraryRoot, folder === '~root' ? '' : folder] : [libraryRoot];
  const row = db().prepare('SELECT * FROM videos WHERE root = ? AND watched = 0' + where + ' ORDER BY random() LIMIT 1')
    .get(...values);
  return row ? decode(row as unknown as VideoRow) : null;
}

export function listCollections() {
  return db().prepare(`SELECT c.id, c.name, count(cv.videoId) AS count
    FROM collections c LEFT JOIN collection_videos cv ON cv.collectionId = c.id
    WHERE c.root = ? GROUP BY c.id ORDER BY c.name COLLATE NOCASE, c.id`)
    .all(libraryRoot).map((row) => ({
      id: String(row.id), name: String(row.name), count: Number(row.count),
    }));
}

export function getCollection(id: string) {
  const row = db().prepare('SELECT id, name FROM collections WHERE root = ? AND id = ?').get(libraryRoot, id);
  return row ? { id: String(row.id), name: String(row.name) } : null;
}

export function createCollection(name: string) {
  const id = randomUUID();
  const result = db().prepare('INSERT INTO collections (id, root, name) VALUES (?, ?, ?) ON CONFLICT(root, name) DO NOTHING')
    .run(id, libraryRoot, name);
  return result.changes ? { id, name } : null;
}

export function renameCollection(id: string, name: string) {
  return Boolean(db().prepare('UPDATE OR IGNORE collections SET name = ? WHERE root = ? AND id = ?').run(name, libraryRoot, id).changes);
}

export function deleteCollection(id: string) {
  return Boolean(db().prepare('DELETE FROM collections WHERE root = ? AND id = ?').run(libraryRoot, id).changes);
}

export function setCollectionMembership(id: string, videoId: string, included: boolean) {
  if (!getCollection(id) || !getVideo(videoId)) return false;
  const statement = included
    ? 'INSERT INTO collection_videos (collectionId, videoId) VALUES (?, ?) ON CONFLICT DO NOTHING'
    : 'DELETE FROM collection_videos WHERE collectionId = ? AND videoId = ?';
  db().prepare(statement).run(id, videoId);
  return true;
}
export function videoCollectionIds(videoIds: string[]) {
  const idsByVideo = new Map<string, string[]>();
  if (!videoIds.length) return idsByVideo;
  const rows = db().prepare(`SELECT cv.videoId, cv.collectionId FROM collection_videos cv
    JOIN collections c ON c.id = cv.collectionId
    WHERE c.root = ? AND cv.videoId IN (${videoIds.map(() => '?').join(', ')})`).all(libraryRoot, ...videoIds);
  for (const row of rows) {
    const id = String(row.videoId);
    const collectionIds = idsByVideo.get(id) ?? [];
    collectionIds.push(String(row.collectionId));
    idsByVideo.set(id, collectionIds);
  }
  return idsByVideo;
}
export function getFolderStats() {
  return db().prepare(`SELECT folder, count(*) AS videos, sum(size) AS bytes
    FROM videos WHERE root = ? GROUP BY folder ORDER BY folder COLLATE NOCASE`)
    .all(libraryRoot).map((row) => ({
      folder: String(row.folder), videos: Number(row.videos), bytes: Number(row.bytes),
    }));
}
