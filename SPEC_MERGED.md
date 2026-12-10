# Video Manager MERGED — combine v1 + approved features from v2/v3/v4/v5/v6 (new worktree)
## Setup
- v1 is on branch main in `~/video-manager` (pushed to GitHub). v2–v6 are in
  worktrees `~/video-manager-v2` … `~/video-manager-v6` on branches
  v2-features, v3-collections, v4-playback, v5-health, v6-peach-ui.
  DO NOT modify any of those directories or stop their servers (ports
  3000–3005).
- Create a new worktree from main: `git worktree add ~/video-manager-merged -b merged`
  (if the branch exists, use it without -b). ALL merge work inside
  `~/video-manager-merged` only. Run the merged version on port 3006 only
  (`npx next start --hostname 0.0.0.0 --port 3006`).
- Generate sample videos with `npm run samples` in the merged worktree and scan them.
## What to merge (user-reviewed decisions — follow exactly)
Base UI: v6-peach-ui — sidebar layout, pill search, borderless poster cards,
teal accent, KPI cards, two-column player with right detail panel + Up Next.
From v2-features (includes the filter-duplication fix, commit c78b377 — the
filter form must keep a stable identity and update from the URL; do NOT
reintroduce a key that changes on every folder switch): folder tree,
duplicates page, check-subtitles workflow, bulk actions, rename, server-side
resume, CSV export, extended stats.
From v3-collections: collections, tags, star ratings, random pick
(今晚睇咩), recently added. EXCLUDE the notes feature entirely.
From v4-playback: ONLY hover preview (scrub thumbnails on hover). EXCLUDE
play queue, keyboard shortcuts, poster picker, speed memory.
From v5-health: health dashboard (/health), scan progress, backup/restore
JSON, scan report. These are back-office management, keep them under the
Manage/Stats area, not on the main library screen.
Keep everything v1 already does: scan, subtitle classification (embedded /
sidecar / named-zh / none / needs-visual-check), grid + search/filter/sort,
player with Range streaming + sidecar subtitles + frame sampler, watched and
subtitle flags.
Tags note: the user mainly tags performer/cast names, not genre/type — keep
tags generic, do not add a separate performer field or force genre tags.
## How to merge
- Use `git merge` of the five branches into the merged branch (order:
  v6-peach-ui, v2-features, v3-collections, v4-playback, v5-health), resolving
  conflicts by hand. If a branch merge proves too tangled, port that
  branch's feature by hand from its worktree instead, and record which
  approach you used per branch in ACCEPTANCE_MERGED.md.
- After merging, `npm install`, `npm run build`, start on port 3006.
## Acceptance (run them yourself before finishing)
- Build succeeds; `curl http://localhost:3006/api/stats` returns the 4
  sample videos with correct subtitle classification.
- Verify EACH merged feature works: folder tree filters; duplicates page
  lists a copied sample as duplicate; check-subtitles marks one video;
  bulk flag works; rename works; resume position is stored server-side;
  CSV export downloads; collections add/remove; tag add/filter; star rating
  saves; random pick returns an unwatched video; recently-added lists
  samples; hover preview cycles thumbnails; /health renders; backup JSON
  downloads and restore round-trips a flag; scan report shows added/removed.
- Regression check: clicking Folders sidebar links 5 times in a row keeps
  exactly ONE filter form (the v2 bug must not come back).
- Write all results to `~/video-manager-merged/ACCEPTANCE_MERGED.md`.
  Commit on branch `merged` in small commits. Do NOT push to GitHub yet.
## Rules
- Work only in `~/video-manager-merged`. Approval for all actions except
  unrecoverable ones. If a step fails twice, record it in
  `~/video-manager-merged/NOTES_MERGED.md` instead of looping. When done,
  print a short summary: what merged cleanly, what needed hand-porting,
  what does not work, and exact Linux/Windows run commands.
