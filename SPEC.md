# Video Manager v1 — SPEC

## Goal
Build a clean, local-first video library manager inspired by Peach
(https://github.com/peach-mitao/peach) — but a small original implementation,
NOT a copy of Peach's code and NOT using Peach's binary. It manages a local
folder of MP4 files. Primary user: Windows home PC, library at
`E:\Special\V\` (893 MP4s in A–Z subfolders). This build runs on Linux
(Cloud VM) for testing, and must also run on Windows with the same commands.

## Non-goals (v1)
- No external metadata scraping, no video-code lookup, no performer/studio
  databases, no downloads, no magnet/qBittorrent, no AI assistant, no auth,
  no cloud sync, no user accounts. Everything is local.

## Tech (use exactly this stack)
- Next.js App Router + TypeScript + Tailwind CSS, Node 22.
- SQLite for the library index. Prefer Node's built-in `node:sqlite` if it
  works on Node 22.23; otherwise `better-sqlite3`. If a native build fails,
  fall back to a plain JSON index file and say so in the README — do not
  block the whole build on SQLite.
- ffprobe / ffmpeg for metadata, thumbnails and frame sampling. They are
  NOT installed on this VM yet: install them yourself (first try
  `sudo apt-get update && sudo apt-get install -y ffmpeg`; if that fails,
  download a static ffmpeg build into `~/.local/bin` and add it to PATH).
- No Electron. The app is a web app served on localhost.

## Library root
- Configurable by env var `LIBRARY_ROOT`. Default:
  `~/video-manager/sample-library`.
- Never hard-code the user's home Windows path. On Windows the user will
  set `LIBRARY_ROOT=E:\Special\V`.

## Features (v1, all required)
1. **Scan**: recursively find `.mp4` files under LIBRARY_ROOT. For each file
   run ffprobe and store: relative path, folder (first-level A–Z folder),
   filename, size bytes, duration seconds, width, height, video codec,
   audio codec, modified time. Re-scan is idempotent: update changed files,
   remove deleted files from the index, keep manual flags.
2. **Subtitle status** — the most important feature. For each video compute
   one of: `embedded` (ffprobe finds a subtitle stream), `sidecar` (a
   `.srt` / `.ass` / `.vtt` file exists next to the video with the same
   stem), `named-zh` (filename ends `_zh.mp4` or a `*_zh-TW.srt` exists
   with the same stem), `none` (no embedded track, no sidecar, no zh
   naming), `needs-visual-check` (no embedded/sidecar found — hard-burned
   subtitles cannot be detected by ffprobe, so this is the honest label
   for "may have hard-burned subs, check frames"). Store the evidence
   (stream list / sidecar filenames) in the DB.
3. **Thumbnails**: for each video extract 3 JPEG thumbnails (at ~10%, 50%,
   90% of duration, 320px wide) with ffmpeg, stored under
   `~/video-manager/.data/thumbs/<video-id>_<n>.jpg`. Serve them via API.
4. **Library UI** (`/`): responsive grid of video cards (thumbnail,
   filename, folder, duration, size, subtitle-status badge). Search by
   filename substring. Filters: folder (A–Z), subtitle status, watched
   flag. Sort: filename, duration, size, modified time. Stats bar on top:
   total videos, total size, total duration, counts per subtitle status.
5. **Player page** (`/video/[id]`): HTML5 `<video>` with HTTP Range
   streaming, playback speed control, resume from last position
   (localStorage is fine for v1), sidecar subtitle track if one exists
   (serve it as a WebVTT-compatible track), and a "sample frames" section
   showing the 3 thumbnails large so the user can visually check for
   hard-burned subtitles.
6. **Manual flags**: mark a video watched / unwatched, and override its
   subtitle status (e.g. after visual check, set to `subtitled` or
   `no-subtitles`). Persist in SQLite. Manual overrides survive re-scan.
7. **API routes** (Next.js route handlers under `app/api/`):
   - `GET /api/scan` — trigger a scan, return counts (scanned/added/
     updated/removed).
   - `GET /api/videos?q=&folder=&subtitle=&watched=&sort=&order=` —
     filtered list, paginated (50 per page).
   - `GET /api/videos/[id]`, `POST /api/videos/[id]/flag` (watched,
     subtitle override).
   - `GET /api/videos/[id]/thumb?n=0|1|2`, `GET /api/stream/[id]`
     (Range support), `GET /api/videos/[id]/subtitle` (sidecar file if
     present, else 404), `GET /api/stats`.
8. **Test data**: generate a `sample-library/` with ffmpeg (testsrc video,
   4 files in folders A and B):
   - `A/sample-embedded.mp4` — with an embedded subtitle stream (use
     ffmpeg `-f lavfi -i subtitles=...` or a mov_text track).
   - `A/sample-sidecar.mp4` + `A/sample-sidecar.srt`.
   - `B/sample-zh_zh.mp4` (named-zh case) — plain video, no subs.
   - `B/sample-none.mp4` — plain video, no subs at all.
   If an embedded subtitle track is hard to generate with ffmpeg alone,
   create it with the simplest working ffmpeg command you can verify, and
   document the exact command in the README. The scan must classify all
   four correctly (embedded / sidecar / named-zh / none-or-needs-visual).
9. **README.md**: how to run on Linux AND on Windows (install Node 22,
   install ffmpeg and put it on PATH, set LIBRARY_ROOT, `npm install`,
   `npm run dev`, open http://localhost:3000), how the subtitle statuses
   are decided, and the known limitation about hard-burned subtitles.

## Acceptance checks (run them yourself before finishing)
- `npm install` succeeds, `npm run build` succeeds.
- `npm run dev` (or `npm start` after build) serves the app; `curl`
  `http://localhost:3000/api/stats` returns JSON with the sample counts.
- Scan finds all 4 sample videos with the correct subtitle status and
  thumbnails exist on disk.
- The player page loads and the video element has a working stream URL.
- Write the results of these checks, including the exact commands and
  outputs, in `~/video-manager/ACCEPTANCE.md`.

## Working rules
- Work only inside `~/video-manager`. Do not touch anything outside it
  except installing ffmpeg/system packages.
- Use git: `git init` if needed, commit progress in small commits.
- You have approval for all actions except unrecoverable ones (do not
  delete anything outside the project, do not `rm -rf` outside it).
- If a step fails twice, record the failure and the next thing to try in
  `~/video-manager/NOTES.md` instead of looping forever.
- When done, print a short summary: what works, what does not, and the
  exact commands to run the app on Linux and on Windows.
