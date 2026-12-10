# Video Manager v3 — Collections & Discovery (new worktree)
## Setup
- v1 is finished on master in `~/video-manager`; v2 is being built in `~/video-manager-v2`.
  DO NOT touch either directory or their running servers (ports 3000, 3001).
- Create a new worktree from master: `git worktree add ~/video-manager-v3 -b v3-collections`
  (if the branch exists, use it without -b). ALL v3 work inside `~/video-manager-v3` only.
- Run v3 on port 3002 only (`npx next start --hostname 0.0.0.0 --port 3002`).
- Generate sample videos with `npm run samples` in the v3 worktree and scan them.
## Features
1. **Collections**: create / rename / delete named collections (e.g. 未睇、想再睇);
   add or remove videos from a collection (from video page and from grid);
   a collections list page and a per-collection view. API: GET/POST /api/collections,
   POST /api/collections/[id]/videos, DELETE for removal.
2. **Tags**: free-text tags per video (add/remove on the video page), filter the
   library grid by tag, show tags on grid cards.
3. **Ratings & notes**: star rating 1–5 and a short notes field per video, saved
   in the DB, shown on the video page and sortable by rating.
4. **Random pick (今晚睇咩)**: a button on the library page that picks a random
   unwatched video, optionally limited to the selected folder; show it as a
   highlighted card with a Play button.
5. **Recently added**: home page section listing the 10 most recently scanned
   videos (by first-seen time, store it in the DB at scan time).
## Acceptance
- `npm install`, `npm run build` succeed; server on port 3002 serves
  `curl http://localhost:3002/api/stats`.
- Create a collection, add 2 sample videos, remove 1; add a tag and a rating;
  random pick returns an unwatched video; recently-added lists the 4 samples.
- Write results to `~/video-manager-v3/ACCEPTANCE_V3.md`. Commit on branch
  `v3-collections` in small commits.
## Rules
- Work only in `~/video-manager-v3`. Approval for all actions except
  unrecoverable ones. If a step fails twice, record it in
  `~/video-manager-v3/NOTES_V3.md` instead of looping. When done, print a
  short summary: what works, what does not, exact Linux/Windows run commands.
