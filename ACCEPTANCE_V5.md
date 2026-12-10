# Video Manager v5 acceptance

Verified on Linux with Node 22.23.5, FFmpeg, and headless Chromium. The production server is running on port 3004 from the `v5-health` worktree.

| Check | Result |
| --- | --- |
| Install and build | `npm install`, `npm run samples`, and `npm run build` completed successfully. The sample generator produced four MP4s. |
| Production stats | `curl http://localhost:3004/api/stats` returned four videos in folders A and B, 349,310 bytes, and 22 seconds. |
| Health dashboard | Chromium rendered both folder bar charts and the subtitle-status donut. The initial subtitle coverage was 75%. After setting one video to watched and overriding its status to No subtitles, the dashboard showed 25% watched, 50% coverage, and one video needing visual review. Coverage counts embedded, sidecar, filename-based, and manually marked subtitles. |
| Scan progress | The initial scan exposed discovery followed by 0, 1, 2, and 3 of 4 files processed through `GET /api/scan?progress`. Chromium also displayed a processed/total message during a library scan. |
| Scan report | Adding a temporary copy reported its relative path under Added. Updating its modification time reported it under Changed. Deleting it reported it under Removed. Chromium confirmed the added and removed paths in the report. The library returned to four videos. |
| Backup and restore | Chromium downloaded the JSON, changed a watched flag, uploaded the backup, and confirmed the flag returned. API checks confirmed round trips for watched, subtitle override, rating, notes, tags, and collections. Restore skipped missing paths, including a deleted file still in the index, and rejected invalid flag types without changing stored values. |

The v1 UI has editing controls for watched flags and subtitle overrides. Ratings, notes, tags, and collections can be stored through restore and exported again. The backup uses slash-separated paths relative to the library root. On a new machine, scan the target library before importing. Windows execution was not tested.

## Linux

Use Node 22.13 or later in the Node 22 series and install FFmpeg and FFprobe on PATH.

```bash
cd ~/video-manager-v5
npm install
npm run samples
npm run build
npx next start --hostname 0.0.0.0 --port 3004
```

## Windows PowerShell

Use Node 22.13 or later in the Node 22 series and add the FFmpeg build's `bin` directory to PATH.

```powershell
Set-Location "$HOME\video-manager-v5"
npm.cmd install
npm.cmd run samples
npm.cmd run build
npx.cmd next start --hostname 0.0.0.0 --port 3004
```

Open http://localhost:3004 and click **Scan library**. For your own library, set `LIBRARY_ROOT` to its directory before starting the server.
