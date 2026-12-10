import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { dataDir, libraryRoot } from './files';
import { groupDuplicates, type DuplicateMember } from './duplicates';
import { statuses, type Override, type Video } from './model';

type VideoRow = Omit<Video, 'evidence' | 'watched' | 'subtitleStatus'> & { evidence: string; watched: number };
export type ScanVideo = Omit<Video, 'watched' | 'subtitleOverride' | 'subtitleStatus' | 'lastPosition'>;
let instance: DatabaseSync;

export function db() {
  if (instance) return instance;
  mkdirSync(dataDir, { recursive: true });
  const connection = new DatabaseSync(path.join(dataDir, 'library.sqlite'));
  connection.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY, root TEXT NOT NULL, relativePath TEXT NOT NULL,
      filename TEXT NOT NULL, folder TEXT NOT NULL, size INTEGER NOT NULL,
      duration REAL NOT NULL, width INTEGER, height INTEGER, videoCodec TEXT,
      audioCodec TEXT, modified REAL NOT NULL, detectedStatus TEXT NOT NULL,
      evidence TEXT NOT NULL, sidecar TEXT, watched INTEGER NOT NULL DEFAULT 0,
      subtitleOverride TEXT, fileHash TEXT, lastPosition REAL
    );
    CREATE INDEX IF NOT EXISTS videos_root ON videos(root);
  `);
  connection.exec('BEGIN IMMEDIATE');
  try {
    const columns = new Set(connection.prepare('PRAGMA table_info(videos)').all().map((row) => row.name));
    if (!columns.has('fileHash')) connection.exec('ALTER TABLE videos ADD COLUMN fileHash TEXT');
    if (!columns.has('lastPosition')) connection.exec('ALTER TABLE videos ADD COLUMN lastPosition REAL');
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
      width, height, videoCodec, audioCodec, modified, detectedStatus, evidence, sidecar, fileHash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET size = excluded.size, duration = excluded.duration,
      width = excluded.width, height = excluded.height, videoCodec = excluded.videoCodec,
      audioCodec = excluded.audioCodec, modified = excluded.modified,
      detectedStatus = excluded.detectedStatus, evidence = excluded.evidence, sidecar = excluded.sidecar, fileHash = excluded.fileHash
  `);
  const remove = database.prepare('DELETE FROM videos WHERE root = ? AND id = ?');
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const v of videos) {
      upsert.run(v.id, libraryRoot, v.relativePath, v.filename, v.folder, v.size, v.duration,
        v.width, v.height, v.videoCodec, v.audioCodec, v.modified, v.detectedStatus, JSON.stringify(v.evidence), v.sidecar, v.fileHash);
    }
    for (const id of removed) remove.run(libraryRoot, id);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function listVideos(params: URLSearchParams, relatedTo?: Pick<Video, 'id' | 'folder'>) {
  const filters = ['root = ?'];
  const values: SQLInputValue[] = [libraryRoot];
  if (relatedTo) {
    filters.push('id != ? AND folder = ?');
    values.push(relatedTo.id, relatedTo.folder);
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
  const sort = requestedSort === 'modifiedTime' ? 'modified'
    : requestedSort === 'duration' || requestedSort === 'size' || requestedSort === 'modified' ? requestedSort
    : 'filename COLLATE NOCASE';
  const order = params.get('order') === 'desc' ? 'DESC' : 'ASC';
  const where = filters.join(' AND ');
  const total = Number(db().prepare('SELECT count(*) AS total FROM videos WHERE ' + where).get(...values)?.total);
  const pageSize = relatedTo ? 6 : 50;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const requestedPage = Number(params.get('page'));
  const page = Number.isSafeInteger(requestedPage) ? Math.min(Math.max(1, requestedPage), pages) : 1;
  const items = db().prepare(`SELECT * FROM videos WHERE ${where} ORDER BY ${sort} ${order}, id LIMIT ? OFFSET ?`)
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
