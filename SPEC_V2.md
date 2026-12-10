# Video Manager v2 — SPEC (new worktree, do NOT touch v1)

## Setup: new worktree first
- v1 is finished and committed on the main branch in `~/video-manager`,
  with a production server running on port 3000 from that directory.
  DO NOT modify `~/video-manager` in place and DO NOT stop that server.
- Create a new git worktree for v2:
  `git worktree add ~/video-manager-v2 -b v2-features`
  (if that branch already exists, use `git worktree add ~/video-manager-v2 v2-features`).
- Do ALL v2 work inside `~/video-manager-v2` only. Copy the sample
  library and `.data` behaviour by re-running the scan there (do not copy
  the v1 SQLite file by hand — let the v2 app build its own index).
- When v2 is done, run it on port 3001 (not 3000) so both versions can
  run side by side for comparison.

## Goal
Add the useful v1.1 features below to the Video Manager, keeping
everything v1 already does working. Local-first, no external scraping,
no downloads, no AI, no auth, no cloud.

## Features (all required unless marked optional)
1. **Browse by folder**: a folder tree / sidebar listing first-level
   folders (A–Z) with video counts per folder; clicking a folder filters
   the grid. Keep the existing folder filter working too.
2. **Duplicate detection**: on scan, compute a fast file hash (SHA-256 of
   the first 1 MB + file size is acceptable for v1; full-file hash is
   optional) and store it. Add a "Duplicates" view (`/duplicates`) listing
   groups with the same size + duration (±1s) or the same hash, showing
   each file's path, size and subtitle status. Do not auto-delete anything.
3. **Hard-burned subtitle check workflow**: a dedicated page or section
   (`/check-subtitles`) listing videos with status
   `needs-visual-check`, showing their 3 thumbnails large, with one-click
   buttons "Has subtitles" / "No subtitles" that save the manual override
   and move to the next unchecked video. This is the workflow the user
   asked for first: identify which videos have no subtitles.
4. **Bulk actions**: on the library grid, select multiple videos
   (checkboxes) and apply in bulk: mark watched / unwatched, set subtitle
   override (subtitled / no-subtitles). Add API `POST /api/videos/bulk-flag`.
5. **Rename from the UI**: on the video page, allow renaming the file
   (filename only, extension must stay `.mp4`, new name must stay inside
   the same folder, reject path separators and empty names). Update the
   DB row and the file on disk, keep flags. Add API
   `POST /api/videos/[id]/rename`.
6. **Server-side resume**: store last playback position in the DB
   (not only localStorage) so resume works from any browser on the same
   server. Add API `POST /api/videos/[id]/position` and return
   `lastPosition` in the video detail API. Keep localStorage as a fallback.
7. **Export library**: `GET /api/export.csv` — download the whole library
   as CSV (filename, folder, size, duration, resolution, subtitle status,
   watched), plus an "Export CSV" button on the library page.
8. **Stats on the dashboard**: extend `/api/stats` and the stats bar with
   total watched count, total needs-visual-check count, and duplicate
   group count.

## Acceptance checks (run them yourself before finishing)
- `npm install` and `npm run build` succeed in `~/video-manager-v2`.
- Start the v2 server on port 3001 (`npx next start --hostname 0.0.0.0
  --port 3001`); `curl http://localhost:3001/api/stats` returns JSON.
- Scan finds the same 4 sample videos (generate them with
  `npm run samples` in the v2 worktree).
- Duplicates view: create a duplicate by copying one sample file to a
  new name in the sample library, re-scan, and confirm it appears as a
  duplicate group; then remove the copy and re-scan.
- Check-subtitles workflow: open it, mark one video, confirm the override
  persists after a re-scan.
- Bulk flag and rename: exercise both via the UI/API and confirm the DB
  and (for rename) the file on disk change correctly.
- Export CSV downloads and contains all 4 sample videos.
- Write all results, commands and outputs in
  `~/video-manager-v2/ACCEPTANCE_V2.md`. Commit the v2 work on the
  `v2-features` branch in small commits.

## Working rules
- Work only inside `~/video-manager-v2`. Do not stop or modify the v1
  server on port 3000. Do not touch anything outside the two project
  directories except installing packages.
- You have approval for all actions except unrecoverable ones (do not
  delete anything outside the project, do not `rm -rf` outside it).
- If a step fails twice, record it in `~/video-manager-v2/NOTES_V2.md`
  instead of looping forever.
- When done, print a short summary: what works, what does not, and the
  exact commands to run v2 on port 3001 on Linux and on Windows.
