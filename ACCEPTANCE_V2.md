# Video Manager v2 acceptance

Ran on Ubuntu Linux with Node 22.23.5 from `/home/ubuntu/video-manager-v2` on branch `v2-features`. The server used port 3001 and indexed the generated sample library into a new worktree-local SQLite database.

## Install, samples, build, and start

```bash
npm install 2>&1 | tee .install-v2.log
```

```text
up to date, audited 65 packages in 1s

15 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
```

```bash
npm run samples 2>&1 | tee .samples-v2.log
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
NEXT_TELEMETRY_DISABLED=1 npm run build 2>&1 | tee .build-v2.log
```

```text
> video-manager@1.0.0 build
> next build

▲ Next.js 16.5.1 (Turbopack)
✓ Running next.config took 84ms

  Creating an optimized production build ...
✓ Compiled successfully in 1409ms
  Running TypeScript ...
  Finished TypeScript in 8.7s ...
  Collecting page data using 1 worker ...
(node:14857) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
  Generating static pages using 1 worker (0/7) ...
  Generating static pages using 1 worker (1/7)
  Generating static pages using 1 worker (3/7)
  Generating static pages using 1 worker (5/7)
✓ Generating static pages using 1 worker (7/7) in 364ms
  Finalizing page optimization ...

Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /api/export.csv
├ ƒ /api/scan
├ ƒ /api/stats
├ ƒ /api/stream/[id]
├ ƒ /api/videos
├ ƒ /api/videos/[id]
├ ƒ /api/videos/[id]/flag
├ ƒ /api/videos/[id]/position
├ ƒ /api/videos/[id]/rename
├ ƒ /api/videos/[id]/subtitle
├ ƒ /api/videos/[id]/thumb
├ ƒ /api/videos/bulk-flag
├ ƒ /check-subtitles
├ ƒ /duplicates
└ ƒ /video/[id]


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

```bash
unset LIBRARY_ROOT
NEXT_TELEMETRY_DISABLED=1 npx next start --hostname 0.0.0.0 --port 3001 2>&1 | tee .server-v2.log
```

```text
▲ Next.js 16.5.1
- Local:         http://localhost:3001
- Network:       http://0.0.0.0:3001
✓ Ready in 362ms
✓ Running next.config took 65ms
(node:14973) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
```

## Fresh scan and dashboard statistics

```bash
curl -fsS http://localhost:3001/api/stats | tee .stats-before-v2.log
printf '\n'
curl -fsS http://localhost:3001/api/scan | tee .scan-v2.log
printf '\n'
curl -fsS http://localhost:3001/api/stats | tee .stats-after-v2.log
printf '\n'
```

```text
{"totalVideos":0,"totalSize":0,"totalDuration":0,"counts":{"embedded":0,"sidecar":0,"named-zh":0,"none":0,"needs-visual-check":0,"subtitled":0,"no-subtitles":0},"totalWatched":0,"totalNeedsVisualCheck":0,"duplicateGroups":0,"folders":[],"folderCounts":[]}
{"scanned":4,"added":4,"updated":0,"removed":0,"errors":[]}
{"totalVideos":4,"totalSize":349310,"totalDuration":22,"counts":{"embedded":1,"sidecar":1,"named-zh":1,"none":0,"needs-visual-check":1,"subtitled":0,"no-subtitles":0},"totalWatched":0,"totalNeedsVisualCheck":1,"duplicateGroups":0,"folders":["A","B"],"folderCounts":[{"folder":"A","count":2},{"folder":"B","count":2}]}
```

## Browser and API acceptance

The browser check verified folder navigation and filtering, created and removed a sample duplicate, reviewed a video and rescanned, exercised bulk flags and rename, checked a 206 response, resumed in a fresh browser context, and downloaded the four-row CSV. It restored the original filenames and flags.

```bash
mkdir -p .data/browser-tools .data/browser-tmp
npm install --cache "$PWD/.npm-cache" --prefix .data/browser-tools --no-save --no-package-lock playwright-core@1.65.2 @sparticuz/chromium@158.0.1
TMPDIR="$PWD/.data/browser-tmp" node .data/check-v2.mjs 2>&1 | tee .browser-v2.log
```

```text
Indexed sample files: [
  [ 'sample-embedded.mp4', 'embedded' ],
  [ 'sample-none.mp4', 'needs-visual-check' ],
  [ 'sample-sidecar.mp4', 'sidecar' ],
  [ 'sample-zh_zh.mp4', 'named-zh' ]
]
Verified 12 generated JPEGs and 4 stored SHA-256 fingerprints
Folder sidebar and existing folder filter each returned the expected two cards
Duplicate created and listed as one two-file group: {"scanned":5,"added":1,"updated":0,"removed":0,"errors":[]}
Temporary duplicate removed and group cleared: {"scanned":4,"added":0,"updated":0,"removed":1,"errors":[]}
Subtitle review saved no-subtitles, advanced to the empty queue, and survived rescan
Bulk UI marked two videos watched; bulk API set both subtitle overrides
H.264 and WebVTT loaded; a fresh browser context resumed at 2 seconds from SQLite
Rename UI moved the MP4 and SRT; ID, stream, override, watched flag, and resume position survived rescan
CSV attachment filename: video-library.csv
filename,folder,size,duration,resolution,subtitle status,watched
"sample-embedded.mp4","A","65879","4","640x360","subtitled","true"
"sample-sidecar.mp4","A","79933","5","640x360","subtitled","true"
"sample-none.mp4","B","108997","7","640x360","no-subtitles","false"
"sample-zh_zh.mp4","B","94501","6","640x360","named-zh","false"
Restored the original filenames and flags; no browser exceptions
```

<details>
<summary>Exact browser commands saved as .data/check-v2.mjs</summary>

```js
import assert from 'node:assert/strict';
import { access, copyFile, readFile, unlink } from 'node:fs/promises';
import chromium from './browser-tools/node_modules/@sparticuz/chromium/build/index.js';
import { chromium as playwright } from './browser-tools/node_modules/playwright-core/index.mjs';

const origin = 'http://localhost:3001';
const browser = await playwright.launch({ executablePath: await chromium.executablePath(), args: chromium.args });
const context = await browser.newContext({ baseURL: origin, acceptDownloads: true, viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const api = context.request;
const failures = [];
page.on('pageerror', (error) => failures.push(error.message));
const duplicate = 'sample-library/B/sample-duplicate.mp4';
const original = 'sample-library/A/sample-sidecar.mp4';
const renamed = 'sample-library/A/sample-renamed.mp4';
const detail = (id) => `/api/videos/${id}`;
const flags = (id, data) => api.post(detail(id) + '/flag', { data });
const rename = (id, filename) => api.post(detail(id) + '/rename', { data: { filename } });
const scan = async () => {
  const response = await api.get('/api/scan');
  assert.equal(response.status(), 200);
  const result = await response.json();
  assert.deepEqual(result.errors, []);
  return result;
};

try {
  const { items } = await (await api.get('/api/videos')).json();
  assert.equal(items.length, 4);
  const expected = {
    'sample-embedded.mp4': 'embedded', 'sample-sidecar.mp4': 'sidecar',
    'sample-none.mp4': 'needs-visual-check', 'sample-zh_zh.mp4': 'named-zh',
  };
  for (const video of items) {
    assert.equal(video.detectedStatus, expected[video.filename]);
    assert.match(video.fileHash, /^[a-f0-9]{64}$/);
    for (const n of [0, 1, 2]) {
      const bytes = await readFile(`.data/thumbs/${video.id}_${n}.jpg`);
      assert.equal(bytes.readUInt16BE(), 0xffd8);
    }
  }
  console.log('Indexed sample files:', items.map((v) => [v.filename, v.detectedStatus]));
  console.log('Verified 12 generated JPEGs and 4 stored SHA-256 fingerprints');

  const stats = await (await api.get('/api/stats')).json();
  assert.deepEqual(stats.folderCounts, [{ folder: 'A', count: 2 }, { folder: 'B', count: 2 }]);
  assert.equal(stats.totalNeedsVisualCheck, 1);
  assert.equal(stats.duplicateGroups, 0);
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Browse by folder' }).getByRole('link', { name: 'A 2', exact: true }).click();
  await page.waitForURL(/folder=A/);
  await page.getByRole('link', { name: /sample-embedded.mp4/ }).waitFor();
  await page.reload();
  assert.equal(await page.locator('.video-card:visible').count(), 2);
  assert.equal(await page.locator('select[name=folder]:visible').inputValue(), 'A');
  await page.locator('select[name=folder]:visible').selectOption('B');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await page.waitForURL(/folder=B/);
  assert.equal(await page.locator('.video-card:visible').count(), 2);
  console.log('Folder sidebar and existing folder filter each returned the expected two cards');

  await copyFile('sample-library/B/sample-none.mp4', duplicate);
  try {
    const added = await scan();
    assert.deepEqual(added, { scanned: 5, added: 1, updated: 0, removed: 0, errors: [] });
    await page.goto('/duplicates');
    await page.getByRole('heading', { name: '2 matching files' }).waitFor();
    await page.getByRole('link', { name: 'B/sample-none.mp4' }).waitFor();
    await page.getByRole('link', { name: 'B/sample-duplicate.mp4' }).waitFor();
    assert.equal((await (await api.get('/api/stats')).json()).duplicateGroups, 1);
    console.log('Duplicate created and listed as one two-file group:', JSON.stringify(added));
  } finally {
    await unlink(duplicate);
  }
  const removed = await scan();
  assert.equal(removed.removed, 1);
  assert.equal((await (await api.get('/api/stats')).json()).duplicateGroups, 0);
  console.log('Temporary duplicate removed and group cleared:', JSON.stringify(removed));

  const unchecked = items.find((v) => v.filename === 'sample-none.mp4');
  await page.goto('/check-subtitles');
  await page.getByRole('heading', { name: unchecked.filename }).waitFor();
  assert.equal(await page.locator('figure').count(), 3);
  await page.getByRole('button', { name: 'No subtitles', exact: true }).click();
  await page.getByText('No videos need a visual check.').waitFor();
  await scan();
  const reviewed = await (await api.get(detail(unchecked.id))).json();
  assert.equal(reviewed.subtitleOverride, 'no-subtitles');
  assert.equal((await (await api.get('/api/stats')).json()).totalNeedsVisualCheck, 0);
  console.log('Subtitle review saved no-subtitles, advanced to the empty queue, and survived rescan');

  const embedded = items.find((v) => v.filename === 'sample-embedded.mp4');
  const sidecar = items.find((v) => v.filename === 'sample-sidecar.mp4');
  await page.goto('/');
  for (const video of [embedded, sidecar]) {
    await page.getByRole('checkbox', { name: 'Select ' + video.filename, exact: true }).check();
  }
  await page.locator('.bulk-action select:visible').selectOption('watched');
  await page.getByRole('button', { name: 'Apply to selected' }).click();
  await page.getByText('Updated 2 videos').waitFor();
  assert.equal((await (await api.get('/api/stats')).json()).totalWatched, 2);
  const bulk = await api.post('/api/videos/bulk-flag', { data: { ids: [embedded.id, sidecar.id], subtitleOverride: 'subtitled' } });
  assert.deepEqual(await bulk.json(), { updated: 2 });
  for (const video of [embedded, sidecar]) {
    const current = await (await api.get(detail(video.id))).json();
    assert.equal(current.watched, true);
    assert.equal(current.subtitleOverride, 'subtitled');
  }
  console.log('Bulk UI marked two videos watched; bulk API set both subtitle overrides');

  await page.goto('/video/' + sidecar.id);
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
  await page.waitForFunction(() => document.querySelector('track')?.readyState === 2);
  const playback = page.waitForResponse((response) => response.url().endsWith('/position') && response.ok());
  await page.locator('video').evaluate((video) => { video.currentTime = 2; });
  assert.equal((await (await playback).json()).lastPosition, 2);
  const secondContext = await browser.newContext({ baseURL: origin });
  try {
    const fresh = await secondContext.newPage();
    await fresh.goto('/video/' + sidecar.id);
    await fresh.waitForFunction(() => Math.abs((document.querySelector('video')?.currentTime ?? 0) - 2) < 0.05);
  } finally {
    await secondContext.close();
  }
  console.log('H.264 and WebVTT loaded; a fresh browser context resumed at 2 seconds from SQLite');

  assert.equal((await rename(sidecar.id, '../sample.mp4')).status(), 400);
  assert.equal((await rename(sidecar.id, 'sample-embedded.mp4')).status(), 409);
  try {
    await page.getByRole('textbox', { name: 'Filename', exact: true }).fill('sample-renamed.mp4');
    await page.getByRole('button', { name: 'Rename file' }).click();
    await page.getByRole('heading', { name: 'sample-renamed.mp4' }).waitFor();
    await access(renamed);
    await access('sample-library/A/sample-renamed.srt');
    await assert.rejects(access(original), { code: 'ENOENT' });
    const rescanned = await scan();
    assert.deepEqual(rescanned, { scanned: 4, added: 0, updated: 0, removed: 0, errors: [] });
    const row = await (await api.get(detail(sidecar.id))).json();
    assert.equal(row.relativePath, 'A/sample-renamed.mp4');
    assert.equal(row.watched, true);
    assert.equal(row.subtitleOverride, 'subtitled');
    assert.equal(row.lastPosition, 2);
    const range = await api.get('/api/stream/' + sidecar.id, { headers: { Range: 'bytes=0-31' } });
    assert.equal(range.status(), 206);
    assert.equal((await range.body()).length, 32);
    console.log('Rename UI moved the MP4 and SRT; ID, stream, override, watched flag, and resume position survived rescan');
  } finally {
    const restored = await rename(sidecar.id, 'sample-sidecar.mp4');
    assert.equal(restored.status(), 200);
  }

  await page.goto('/');
  const downloading = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Export CSV' }).click();
  const download = await downloading;
  assert.equal(download.suggestedFilename(), 'video-library.csv');
  const csv = await readFile(await download.path(), 'utf8');
  assert.equal(csv.trim().split('\r\n').length, 5);
  for (const file of Object.keys(expected)) assert.ok(csv.includes('"' + file + '"'));
  console.log('CSV attachment filename:', download.suggestedFilename());
  console.log(csv.trim());
  assert.deepEqual(failures, []);

  for (const video of [embedded, sidecar, unchecked]) {
    assert.equal((await flags(video.id, { watched: false, subtitleOverride: null })).status(), 200);
  }
  assert.equal((await api.post(detail(sidecar.id) + '/position', { data: { position: 0 } })).status(), 200);
  console.log('Restored the original filenames and flags; no browser exceptions');
} finally {
  await browser.close();
}
```

</details>

## Final service state

```bash
curl -fsS http://localhost:3001/api/stats | tee .stats-final-v2.log
printf '\n'
ss -ltn '( sport = :3000 or sport = :3001 )' | tee .ports-v2.log
```

```text
{"totalVideos":4,"totalSize":349310,"totalDuration":22,"counts":{"embedded":1,"sidecar":1,"named-zh":1,"none":0,"needs-visual-check":1,"subtitled":0,"no-subtitles":0},"totalWatched":0,"totalNeedsVisualCheck":1,"duplicateGroups":0,"folders":["A","B"],"folderCounts":[{"folder":"A","count":2},{"folder":"B","count":2}]}
State  Recv-Q Send-Q Local Address:Port Peer Address:PortProcess
LISTEN 0      511          0.0.0.0:3001      0.0.0.0:*
LISTEN 0      511          0.0.0.0:3000      0.0.0.0:*
```

## Folder sidebar filter regression

The production browser reproduced the bug on five consecutive sidebar clicks with no reload. The filter form and `VideoGrid` were siblings with the same `params.toString()` key. Each folder change assigned the same new key to both siblings, and React's soft-navigation reconciliation left the previous form in the DOM.

The filter form now renders through a stable client component. Its controlled fields follow the applied URL query and still accept edits before submission. The grid keeps its query key to reset bulk selections on navigation. The sidebar keeps its Next.js links.

### Before the fix

```bash
TMPDIR="$PWD/.data/browser-tmp" node .data/check-folder-navigation.mjs
```

```text
?folder=A  filter forms=2  original node=true  cards=2
?folder=B  filter forms=3  original node=true  cards=2
/  filter forms=4  original node=true  cards=4
?folder=A  filter forms=5  original node=true  cards=2
?folder=B  filter forms=6  original node=true  cards=2
```

### After rebuilding and restarting v2

The production build compiled and passed TypeScript checks. The port 3001 process was confirmed to belong to the v2 worktree before it was restarted.

```bash
NEXT_TELEMETRY_DISABLED=1 npm run build
NEXT_TELEMETRY_DISABLED=1 npx next start --hostname 0.0.0.0 --port 3001
TMPDIR="$PWD/.data/browser-tmp" node .data/check-folder-navigation.mjs --fixed
```

```text
?folder=A  filter forms=1  original node=true  cards=2
?folder=B  filter forms=1  original node=true  cards=2
/  filter forms=1  original node=true  cards=4
?folder=A  filter forms=1  original node=true  cards=2
?folder=B  filter forms=1  original node=true  cards=2
Back, retained query filters, and submitting edited filters passed; no page errors.
```

```bash
for route in / '/?folder=A' '/?folder=B'; do
  count=$(curl -fsS "http://localhost:3001$route" | rg -o '<form[^>]*class="filters"[^>]*>' | wc -l)
  printf '%s filter forms=%s\n' "$route" "$count"
  test "$count" -eq 1 || exit 1
done
```

```text
/ filter forms=1
/?folder=A filter forms=1
/?folder=B filter forms=1
```
