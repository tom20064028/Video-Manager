# Video Manager v6 acceptance

Verified on Linux on branch `v6-peach-ui` in `~/video-manager-v6`. The production server is running at http://localhost:3005.

| Check | Result |
| --- | --- |
| Install and production build | `npm install` and `npm run build` passed with Node 22.23.5 and Next.js 16.5.1. |
| Sample generation and scan | `npm run samples` regenerated four videos. The first scan found and added all four with zero errors. |
| Stats API | `curl -fsS http://localhost:3005/api/stats` returned four videos, 349,310 bytes, 22 seconds, and two videos each in folders A and B. |
| Library HTML, CSS and browser | Confirmed the sidebar, folder counts, search pill, subtitle chips, four KPI cards, borderless 16:9 posters with overlays, and collapsible mobile menu. |
| Player HTML, CSS and browser | Confirmed the 320 px right detail panel, subtitle evidence, flag buttons, all three sample frames, and same-folder Up Next. |
| Library interactions | Chromium exercised Scan, filename search, subtitle and folder filters, duration sorting, and the Folders and Stats views. HTTP checks exercised the combined watched and subtitle filters and page two using temporary index entries that were removed. |
| Playback and flags | Chromium confirmed playback speed, resume after reload, and flag persistence across a rescan. A 128-byte Range request returned HTTP 206. The sidecar returned WebVTT and displayed in Chromium. All three thumbnail URLs returned JPEG. |
| Browser and platform coverage | Desktop and mobile Chromium passed with no page errors. Windows commands are provided below and were not run. |

| Sample | Detected status |
| --- | --- |
| A/sample-embedded.mp4 | Embedded |
| A/sample-sidecar.mp4 | Sidecar |
| B/sample-zh_zh.mp4 | Named ZH |
| B/sample-none.mp4 | Needs visual check |

The No subtitles chip includes the legacy `none` status and the explicit `no-subtitles` override. Subtitled remains available as a separate filter. Up Next shows up to six other videos from the same folder in filename order. Sample flags were reset after verification.

## Linux

Install Node 22.13 or newer in the Node 22 series and put FFmpeg and FFprobe on PATH. From a shell with an unused port 3005:

```bash
cd ~/video-manager-v6
unset LIBRARY_ROOT
npm install
npm run samples
npm run build
npx next start --hostname 0.0.0.0 --port 3005
```

In a second shell:

```bash
curl -fsS http://localhost:3005/api/scan
curl -fsS http://localhost:3005/api/stats
```

## Windows PowerShell

With Node 22, FFmpeg and FFprobe on PATH and the v6 checkout at `$HOME\video-manager-v6`:

```powershell
Set-Location "$HOME\video-manager-v6"
Remove-Item Env:LIBRARY_ROOT -ErrorAction SilentlyContinue
npm.cmd install
npm.cmd run samples
npm.cmd run build
npx.cmd next start --hostname 0.0.0.0 --port 3005
```

In a second PowerShell window:

```powershell
curl.exe -fsS http://localhost:3005/api/scan
curl.exe -fsS http://localhost:3005/api/stats
```
