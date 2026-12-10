# Video Manager v3 acceptance

Verified on Linux with Node.js 22.23.5, Next.js 16.5.1, FFmpeg, and headless Chromium. The production server is running in the `video-manager-v3` tmux socket on port 3002.

| Check | Result |
| --- | --- |
| Install and build | `npm install` and `npm run build` exited successfully. |
| Sample generation and scan | `npm run samples` generated four MP4s. The first browser-triggered scan added all four with zero errors. |
| Stats | `curl -fsS http://localhost:3002/api/stats` returned four videos across folders A and B. |
| Collections | Created 未睇, renamed it to 想再睇, added one sample from the library grid and a second from its video page, and removed one from the collection view. The collection list and API reported one remaining member. Created and deleted a separate collection through the UI. |
| Tags, rating, and notes | Added, removed, and re-added 字幕測試. Filtering by the tag returned one video. Saved a 5-star rating and a short note, confirmed both after reload, and verified descending rating order in the API. |
| Random pick | Marked one sample watched and picked from its folder. 今晚睇咩 selected the unwatched sample in that folder. The highlighted card's Play link opened the player and the browser loaded video metadata. |
| Recently added | The home section showed all four samples. Rescanning retained each sample's first-seen timestamp and its saved metadata. |
| Browser errors | The completed flow reported zero uncaught page errors. |

The sample database includes the verified collection and the tagged, rated video. The Windows commands below were not run in this Linux environment.

## Linux

Install Node.js 22.13 or later in the 22.x series and put FFmpeg and FFprobe on PATH.

```bash
cd ~/video-manager-v3
unset LIBRARY_ROOT
npm install
npm run samples
npm run build
npx next start --hostname 0.0.0.0 --port 3002
```

## Windows PowerShell

Install Node.js 22.13 or later in the 22.x series and put FFmpeg and FFprobe on PATH.

```powershell
Set-Location "$HOME\video-manager-v3"
Remove-Item Env:LIBRARY_ROOT -ErrorAction SilentlyContinue
npm.cmd install
npm.cmd run samples
npm.cmd run build
npx.cmd next start --hostname 0.0.0.0 --port 3002
```

Open http://localhost:3002 and click **Scan library**.
