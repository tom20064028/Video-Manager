# Video Manager

Video Manager indexes local MP4 files and plays them through a web app on localhost. Allow enough time for the first scan to probe every file and generate three frames per video. Later scans reuse unchanged metadata and thumbnails.

## Linux

Install Node.js 22.13 or newer in the Node 22 series. On Ubuntu or Debian, install FFmpeg and FFprobe with the following commands.

```bash
sudo apt-get update && sudo apt-get install -y ffmpeg
node --version
ffmpeg -version
ffprobe -version
cd ~/video-manager
# Optional. Leave LIBRARY_ROOT unset to use the bundled sample-library.
# export LIBRARY_ROOT="/path/to/your/videos"
npm install
npm run dev
```

Open http://localhost:3000 and click **Scan library**. To run the production build, use `npm run build` followed by `npm start`.

## Windows (PowerShell)

Install Node.js 22.13 or newer in the Node 22 series and a Windows FFmpeg build. Add the FFmpeg build's `bin` directory to your user PATH and open a new PowerShell window. Use the directory where you placed the project.

```powershell
node --version
ffmpeg -version
ffprobe -version
Set-Location "$HOME\video-manager"
$env:LIBRARY_ROOT = 'E:\Special\V'
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000 and click **Scan library**. To use the sample library in Windows, omit the `LIBRARY_ROOT` assignment or clear it with `Remove-Item Env:LIBRARY_ROOT -ErrorAction SilentlyContinue`. Use `npm.cmd run build` and `npm.cmd start` for production.

## Subtitle status

The scanner checks these conditions in order.

1. **Embedded** means FFprobe found a subtitle stream.
2. **Sidecar** means an SRT, ASS, or VTT file with the same filename stem is present beside the MP4. The player serves eligible sidecars as WebVTT. Embedded subtitle streams are indexed, and browser playback of those streams depends on browser support.
3. **Named ZH** means the video filename ends in `_zh.mp4` or a matching `<stem>_zh-TW.srt` is present. The player also loads this SRT when it is the available sidecar.
4. **Needs visual check** means the scanner found no subtitle evidence. The API supports the `none` status, but a fresh scan uses the visual-check label in this case because FFprobe cannot see text burned into video frames.

Inspect the three sample frames and set **Subtitled** or **No subtitles** in the player. An override changes the badge, filter, and stats while preserving the automatic status and its evidence. Use **Automatic** to clear the override. Watched flags and overrides survive rescans of the same relative file path. Playback position is stored in the current browser.

The index uses Node's built-in SQLite module at `.data/library.sqlite`. Thumbnails are stored in `.data/thumbs/`. Node 22 may print an experimental SQLite warning. Your browser's codec support determines which MP4 tracks it can play.

## Sample videos

The repository includes four synthetic videos. Regenerate them with `npm run samples` (PowerShell: `npm.cmd run samples`). The embedded sample uses an MP4 `mov_text` subtitle track. To run its exact FFmpeg command separately, use the bundled sidecar as the subtitle input. The generator stages identical cue text for the embedded file.

```text
ffmpeg -hide_banner -loglevel error -y -f lavfi -i testsrc=size=640x360:rate=24 -f lavfi -i sine=frequency=440:sample_rate=44100 -i sample-library/A/sample-sidecar.srt -t 4 -map 0:v:0 -map 1:a:0 -map 2:s:0 -c:s mov_text -c:v libx264 -pix_fmt yuv420p -threads 2 -c:a aac -movflags +faststart sample-library/A/sample-embedded.mp4
```

## Version 2

Use the separate v2 worktree and port 3001. Its default sample library and SQLite index are independent of v1.

Linux:

```bash
cd ~/video-manager-v2
npm install
npm run samples
npm run build
npx next start --hostname 0.0.0.0 --port 3001
```

Windows PowerShell:

```powershell
Set-Location "$HOME\video-manager-v2"
npm.cmd install
npm.cmd run samples
npm.cmd run build
npx.cmd next start --hostname 0.0.0.0 --port 3001
```

Open http://localhost:3001 and click **Scan library**. Set `LIBRARY_ROOT` for a different library. Use `--hostname localhost` to limit access to your own machine.

- **Folders** lists the first-level folders and their video counts. The filters and bulk controls operate on the displayed library page.
- **Duplicates** groups matching file fingerprints or equal-size videos whose durations differ by at most one second. A group can include files connected through another match. The fingerprint covers the first 1 MiB and the file size. Review matches before acting on them.
- **Check subtitles** opens the next pending video and saves your decision with one click. Clear an override in the player to return a video to automatic classification.
- **Rename file** keeps the video in the same folder and moves its matching sidecars. The video URL, flags, thumbnails, and playback position are retained.
- **Export CSV** downloads the whole index regardless of the current filters. Size is in bytes and duration is in seconds.
- Playback position saves to the server during playback and when seeking or pausing. The browser can fall back to its local position when the server has none.
