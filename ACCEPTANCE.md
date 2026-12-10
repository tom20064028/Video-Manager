# Video Manager v1 acceptance

Verified on Ubuntu Linux with Node 22.23.5, npm 10.9.9, FFmpeg 6.1.1, and the production Next.js server bound to localhost. The sample library used the default project path. Windows setup is documented in README.md.

## Install, build, and start

```bash
sudo apt-get update && sudo apt-get install -y ffmpeg
ffmpeg -version | head -1
```

```text
ffmpeg version 6.1.1-3ubuntu5 Copyright (c) 2000-2023 the FFmpeg developers
```

```bash
NEXT_TELEMETRY_DISABLED=1 npm install 2>&1 | tee .install.log
```

```text
added 52 packages, and audited 59 packages in 33s

12 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

```bash
npm run samples
```

```text
> video-manager@1.0.0 samples
> node scripts/samples.mjs

Generated A/sample-embedded.mp4
Generated A/sample-sidecar.mp4
Generated B/sample-zh_zh.mp4
Generated B/sample-none.mp4
```

```bash
NEXT_TELEMETRY_DISABLED=1 npm run build 2>&1 | tee .build.log
```

```text
> video-manager@1.0.0 build
> next build

▲ Next.js 16.5.1 (Turbopack)
✓ Running next.config took 56ms

  Creating an optimized production build ...
✓ Compiled successfully in 1022ms
  Running TypeScript ...
  Finished TypeScript in 4.9s ...
  Collecting page data using 1 worker ...
(node:8040) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
  Generating static pages using 1 worker (0/5) ...
  Generating static pages using 1 worker (1/5)
  Generating static pages using 1 worker (2/5)
  Generating static pages using 1 worker (3/5)
✓ Generating static pages using 1 worker (5/5) in 303ms
  Finalizing page optimization ...

Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /api/scan
├ ƒ /api/stats
├ ƒ /api/stream/[id]
├ ƒ /api/videos
├ ƒ /api/videos/[id]
├ ƒ /api/videos/[id]/flag
├ ƒ /api/videos/[id]/subtitle
├ ƒ /api/videos/[id]/thumb
└ ƒ /video/[id]


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

```bash
unset LIBRARY_ROOT
NEXT_TELEMETRY_DISABLED=1 npm start 2>&1 | tee .server.log
```

```text
> video-manager@1.0.0 start
> next start --hostname localhost

▲ Next.js 16.5.1
- Local:         http://localhost:3000
- Network:       http://localhost:3000
✓ Ready in 296ms
✓ Running next.config took 29ms
(node:8081) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
```

## Sample scan, stats, thumbnails, and playback endpoint

The commands below were run using `bash -x .data/check-http.sh > .http.log 2> .http-trace.log`. The first scan started with an empty index. All 12 JPEGs were verified on disk.

```bash
set -euo pipefail
base=http://localhost:3000
curl -fsS "$base/api/scan"; printf '\n'
curl -fsS "$base/api/stats"; printf '\n'
curl -fsS "$base/api/videos?q=&folder=&subtitle=&watched=&sort=filename&order=asc" > .data/acceptance-videos.json
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const listing = JSON.parse(readFileSync('.data/acceptance-videos.json'));
const expected = {
  'sample-embedded.mp4': 'embedded',
  'sample-sidecar.mp4': 'sidecar',
  'sample-zh_zh.mp4': 'named-zh',
  'sample-none.mp4': 'needs-visual-check',
};
assert.equal(listing.total, 4);
assert.equal(listing.pageSize, 50);
assert.equal(listing.items.length, 4);
for (const video of listing.items) {
  assert.equal(video.detectedStatus, expected[video.filename]);
  const sizes = [0, 1, 2].map(n => {
    const file = '.data/thumbs/' + video.id + '_' + n + '.jpg';
    assert.equal(readFileSync(file).readUInt16BE(), 0xffd8);
    return statSync(file).size;
  });
  console.log(video.relativePath, video.detectedStatus, 'JPEG bytes:', sizes.join(', '));
}
JS
id=$(node -p "require('./.data/acceptance-videos.json').items.find(v => v.detectedStatus === 'sidecar').id")
curl -fsS "$base/video/$id" > .data/acceptance-player.html
grep -oE '<(video|track)[^>]+>' .data/acceptance-player.html
curl -fsS -D - -o .data/acceptance-range.bin -H 'Range: bytes=0-31' "$base/api/stream/$id" | tr -d '\r' | grep -Ei '^(HTTP/|accept-ranges:|content-(length|range|type):)'
wc -c .data/acceptance-range.bin
curl -fsS "$base/api/videos/$id/subtitle"
curl -fsS -o .data/acceptance-thumb.jpg -w 'Thumbnail HTTP %{http_code}, %{content_type}, %{size_download} bytes\n' "$base/api/videos/$id/thumb?n=2"
curl -sS -o /dev/null -w 'Unsatisfiable range HTTP %{http_code}\n' -H 'Range: bytes=99999999-' "$base/api/stream/$id"
curl -fsS "$base/api/videos?q=SIDE&folder=A&subtitle=sidecar&watched=false&sort=size&order=desc" | node -e 'const x = JSON.parse(require("fs").readFileSync(0)); require("assert").equal(x.total,1); console.log("Filtered result:", x.items[0].filename)'
```

```text
{"scanned":4,"added":4,"updated":0,"removed":0,"errors":[]}
{"totalVideos":4,"totalSize":349310,"totalDuration":22,"counts":{"embedded":1,"sidecar":1,"named-zh":1,"none":0,"needs-visual-check":1,"subtitled":0,"no-subtitles":0},"folders":["A","B"]}
A/sample-embedded.mp4 embedded JPEG bytes: 5672, 6163, 6170
B/sample-none.mp4 needs-visual-check JPEG bytes: 5677, 6198, 5670
A/sample-sidecar.mp4 sidecar JPEG bytes: 5677, 6285, 6156
B/sample-zh_zh.mp4 named-zh JPEG bytes: 5670, 6291, 6282
<video controls="" playsInline="" preload="metadata" src="/api/stream/945df13e49f0c033ee043befb30a8953f2187ca6123431ce5f990ff27449e180">
<track kind="subtitles" label="sample-sidecar.srt" src="/api/videos/945df13e49f0c033ee043befb30a8953f2187ca6123431ce5f990ff27449e180/subtitle" default=""/>
HTTP/1.1 206 Partial Content
accept-ranges: bytes
content-range: bytes 0-31/79933
content-type: video/mp4
32 .data/acceptance-range.bin
WEBVTT

00:00.500 --> 00:03.000
Video Manager sample subtitle
Thumbnail HTTP 200, image/jpeg, 6156 bytes
Unsatisfiable range HTTP 416
Filtered result: sample-sidecar.mp4
```

## Add, update, and remove

Used a temporary copy of a sample and left the library at its original four files.

```bash
base=http://localhost:3000
fixture=sample-library/B/temporary-acceptance.mp4
cp sample-library/B/sample-none.mp4 "$fixture"
curl -fsS "$base/api/scan" | tee .scan-add.log; printf '\n'
touch -m -t 202601010101 "$fixture"
curl -fsS "$base/api/scan" | tee .scan-update.log; printf '\n'
unlink "$fixture"
curl -fsS "$base/api/scan" | tee .scan-remove.log; printf '\n'
curl -fsS "$base/api/stats"; printf '\n'
```

```text
{"scanned":5,"added":1,"updated":0,"removed":0,"errors":[]}
{"scanned":5,"added":0,"updated":1,"removed":0,"errors":[]}
{"scanned":4,"added":0,"updated":0,"removed":1,"errors":[]}
{"totalVideos":4,"totalSize":349310,"totalDuration":22,"counts":{"embedded":1,"sidecar":1,"named-zh":1,"none":0,"needs-visual-check":1,"subtitled":0,"no-subtitles":0},"folders":["A","B"]}
```

## Chromium end-to-end check

The browser check exercised the library, search, scan button, player, sidecar cues, sample frames, speed, resume, and persistent flags. The check restored the sample flags at the end.

```bash
mkdir -p .data/browser-tools .data/browser-tmp
npm install --cache "$PWD/.npm-cache" --prefix .data/browser-tools --no-save --no-package-lock playwright-core @sparticuz/chromium
TMPDIR="$PWD/.data/browser-tmp" node .data/check-browser.mjs 2>&1 | tee .browser.log
```

```text
Library rendered four cards; UI rescan returned {"scanned":4,"added":0,"updated":0,"removed":0,"errors":[]}
Player decoded H.264, loaded one WebVTT cue, showed three frames, changed speed, and resumed at 2 seconds
Watched flag and subtitle override survived rescan and reload; no page exceptions
```

<details>
<summary>Browser check script saved as .data/check-browser.mjs</summary>

```js
import assert from 'node:assert/strict';
import chromium from './browser-tools/node_modules/@sparticuz/chromium/build/index.js';
import { chromium as playwright } from './browser-tools/node_modules/playwright-core/index.mjs';

const browser = await playwright.launch({ executablePath: await chromium.executablePath(), args: chromium.args });
try {
  const page = await browser.newPage({ baseURL: 'http://localhost:3000', viewport: { width: 1280, height: 900 } });
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  await page.goto('http://localhost:3000');
  await page.getByRole('heading', { name: 'Video library' }).waitFor();
  assert.equal(await page.locator('.video-card').count(), 4);
  const scanResponse = page.waitForResponse(r => r.url().endsWith('/api/scan'));
  await page.getByRole('button', { name: 'Scan library' }).click();
  const scan = await (await scanResponse).json();
  assert.deepEqual(scan, { scanned: 4, added: 0, updated: 0, removed: 0, errors: [] });
  console.log('Library rendered four cards; UI rescan returned', JSON.stringify(scan));

  await page.getByRole('searchbox').fill('sidecar');
  await page.getByRole('button', { name: 'Apply' }).click();
  await page.waitForURL(/q=sidecar/);
  assert.equal(await page.locator('.video-card').count(), 1);
  await page.getByRole('link', { name: /sample-sidecar.mp4/ }).click();
  await page.getByRole('heading', { name: 'sample-sidecar.mp4' }).waitFor();
  const video = page.locator('video');
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
  assert.equal(await video.evaluate(v => v.duration), 5);
  await page.waitForFunction(() => document.querySelector('track')?.readyState === 2);
  assert.equal(await video.evaluate(v => v.textTracks[0].cues.length), 1);
  assert.equal(await page.locator('figure').count(), 3);
  await page.getByLabel('Playback speed').selectOption('1.5');
  assert.equal(await video.evaluate(v => v.playbackRate), 1.5);
  await video.evaluate(async v => {
    await v.play();
    v.pause();
    v.currentTime = 2;
  });
  await page.waitForFunction(() => Object.entries(localStorage).some(([key, value]) => key.includes(':position:') && Number(value) === 2));
  await page.reload();
  await page.waitForFunction(() => document.querySelector('video')?.currentTime >= 2);
  console.log('Player decoded H.264, loaded one WebVTT cue, showed three frames, changed speed, and resumed at 2 seconds');

  const watched = page.getByRole('checkbox', { name: 'Watched' });
  const status = page.getByLabel('Subtitle status');
  await watched.check();
  await page.getByText('Flags saved').waitFor();
  await status.selectOption('no-subtitles');
  await page.getByText("Flags saved").waitFor();
  const id = page.url().split('/').at(-1);
  const api = page.request;
  const flags = await (await api.get('/api/videos/' + id)).json();
  assert.equal(flags.watched, true);
  assert.equal(flags.subtitleOverride, 'no-subtitles');
  await api.get('/api/scan');
  await page.reload();
  assert.equal(await watched.isChecked(), true);
  assert.equal(await status.inputValue(), 'no-subtitles');
  assert.deepEqual(failures, []);
  console.log('Watched flag and subtitle override survived rescan and reload; no page exceptions');
  await api.post('/api/videos/' + id + '/flag', { data: { watched: false, subtitleOverride: null } });
} finally {
  await browser.close();
}
```

</details>
