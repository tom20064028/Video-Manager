# Video Manager merged acceptance

Verified on Ubuntu Linux in `~/video-manager-merged` on branch `merged`. The production server was started on port 3006. The source worktrees and servers were left alone. No changes were pushed.

## Integration by branch

| Branch | Approach | Result |
| --- | --- | --- |
| `v6-peach-ui` | Clean Git merge | Sidebar, pill search, poster cards, teal theme, KPI strip, and two-column player with Up Next. |
| `v2-features` | Git merge with manual conflict resolution | Folder tree, duplicates, review queue, bulk flags, rename, CSV, resume, and stats integrated into the v6 interface. The stable form from the `c78b377` fix was retained. |
| `v3-collections` | Git merge with manual conflict resolution | Collections, tags, ratings, unwatched random pick, and recent videos. Video notes were removed from the merged schema, API, and UI. |
| `v4-playback` | Hover preview ported by hand | The mouse preview timer and frame rotation were integrated into the shared v6 card. The remaining v4 changes were excluded. |
| `v5-health` | Git merge with manual conflict resolution | Health, scan progress and reports, and backup/restore under Manage. Backup and restore use the merged flags, tags, ratings, and collection membership stores. |

## Install, generate, build, and start

```bash
npm install 2>&1 | tee .install-merged.log
```

```text
added 58 packages, and audited 65 packages in 19s

15 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
npm notice
npm notice New major version of npm available! 10.9.9 -> 12.2.3
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
npm notice To update run: npm install -g npm@12.2.3
npm notice
```

```bash
npm run samples 2>&1 | tee .samples-merged.log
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
NEXT_TELEMETRY_DISABLED=1 npm run build 2>&1 | tee .build-merged.log
```

```text
> video-manager@1.0.0 build
> next build

▲ Next.js 16.5.1 (Turbopack)
✓ Running next.config took 57ms

  Creating an optimized production build ...
✓ Compiled successfully in 13.4s
  Running TypeScript ...
  Finished TypeScript in 8.7s ...
  Collecting page data using 1 worker ...
(node:21552) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
  Generating static pages using 1 worker (0/10) ...
  Generating static pages using 1 worker (2/10)
  Generating static pages using 1 worker (4/10)
  Generating static pages using 1 worker (7/10)
✓ Generating static pages using 1 worker (10/10) in 247ms
  Finalizing page optimization ...

Route (app)
┌ ƒ /
├ ○ /_not-found
├ ƒ /api/backup.json
├ ƒ /api/collections
├ ƒ /api/collections/[id]
├ ƒ /api/collections/[id]/videos
├ ƒ /api/export.csv
├ ƒ /api/restore.json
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
├ ƒ /api/videos/random
├ ƒ /check-subtitles
├ ƒ /collections
├ ƒ /collections/[id]
├ ƒ /duplicates
├ ƒ /health
└ ƒ /video/[id]


○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

```bash
unset LIBRARY_ROOT
NEXT_TELEMETRY_DISABLED=1 npx next start --hostname 0.0.0.0 --port 3006 2>&1 | tee .server-merged.log
```

```text
▲ Next.js 16.5.1
- Local:         http://localhost:3006
- Network:       http://0.0.0.0:3006
✓ Ready in 263ms
✓ Running next.config took 35ms
(node:21672) ExperimentalWarning: SQLite is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
```

## Fresh sample index

```bash
curl -fsS http://localhost:3006/api/scan
printf '\n'
curl -fsS http://localhost:3006/api/stats
printf '\n'
```

```text
{"scanned":4,"added":4,"updated":0,"removed":0,"errors":[],"report":{"added":["A/sample-embedded.mp4","A/sample-sidecar.mp4","B/sample-none.mp4","B/sample-zh_zh.mp4"],"changed":[],"removed":[]}}
{"totalVideos":4,"totalSize":349310,"totalDuration":22,"counts":{"embedded":1,"sidecar":1,"named-zh":1,"none":0,"needs-visual-check":1,"subtitled":0,"no-subtitles":0},"watchedVideos":0,"totalWatched":0,"totalNeedsVisualCheck":1,"duplicateGroups":0,"folders":["A","B"],"folderCounts":[{"folder":"A","count":2},{"folder":"B","count":2}]}
```

## Browser and API workflows

The browser run completed with exit code 0. It restored the original sample names and flags, cleared the saved test position, and removed the temporary collection and duplicate.

```bash
mkdir -p .data/browser-tools .data/browser-tmp
npm install --cache "$PWD/.npm-cache" --prefix .data/browser-tools --no-save --no-package-lock playwright-core@1.65.2 @sparticuz/chromium@158.0.1
TMPDIR="$PWD/.data/browser-tmp" node .data/check-merged.mjs 2>&1 | tee .browser-merged.log
```

```text
Four subtitle classifications and all 12 JPEG thumbnails verified
Folder A · 2 cards · one filter form, same DOM node
Folder B · 2 cards · one filter form, same DOM node
Folder (all) · 4 cards · one filter form, same DOM node
Folder A · 2 cards · one filter form, same DOM node
Folder B · 2 cards · one filter form, same DOM node
Recently added listed four samples and random pick returned an unwatched video
Hover cycled frames 2 → 0 → 1 and restored the poster on exit
Scan progress was active; duplicate grouped; added report: {"added":["B/acceptance-duplicate.mp4"],"changed":[],"removed":[]}
Health charts rendered; Manage scan report showed removal: {"added":[],"changed":[],"removed":["B/acceptance-duplicate.mp4"]}
Subtitle review saved no-subtitles and survived a rescan
Bulk UI marked two videos watched and bulk API set both overrides
Two-column player rendered Up Next; WebVTT, byte range, and fresh-context server resume passed
Rename moved the MP4 and SRT and retained the ID, flags, and saved position
Created a collection and added and removed a video through the UI
Generic tag saved and filtered the library; five-star rating persisted
CSV downloaded with four rows; backup download and restore round-tripped watched, tag, rating, and membership; no page errors
```

<details>
<summary>Browser and API check script saved as .data/check-merged.mjs</summary>

```js
import assert from 'node:assert/strict';
import { access, copyFile, readFile, unlink } from 'node:fs/promises';
import chromium from './browser-tools/node_modules/@sparticuz/chromium/build/index.js';
import { chromium as playwright } from './browser-tools/node_modules/playwright-core/index.mjs';

const origin = 'http://localhost:3006';
const browser = await playwright.launch({ executablePath: await chromium.executablePath(), args: chromium.args });
const context = await browser.newContext({ baseURL: origin, acceptDownloads: true, viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const api = context.request;
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
async function json(path, method = 'GET', data) {
  const response = await api.fetch(path, { method, data });
  assert.ok(response.ok(), method + ' ' + path + ': ' + response.status() + ' ' + await response.text());
  return response.status() === 204 ? null : response.json();
}
const scan = () => json('/api/scan');
const detail = (id) => '/api/videos/' + id;
const flags = (id, data) => json(detail(id) + '/flag', 'POST', data);
const rename = (id, filename) => json(detail(id) + '/rename', 'POST', { filename });
const backup = await json('/api/backup.json');
const { items } = await json('/api/videos');
const sidecar = items.find((video) => video.filename === 'sample-sidecar.mp4');
const unchecked = items.find((video) => video.filename === 'sample-none.mp4');
const embedded = items.find((video) => video.filename === 'sample-embedded.mp4');
let collection;
try {
  assert.deepEqual(Object.fromEntries(items.map((v) => [v.filename, v.detectedStatus])), {
    'sample-embedded.mp4': 'embedded', 'sample-none.mp4': 'needs-visual-check',
    'sample-sidecar.mp4': 'sidecar', 'sample-zh_zh.mp4': 'named-zh',
  });
  for (const item of items) {
    for (const n of [0, 1, 2]) assert.equal((await readFile(`.data/thumbs/${item.id}_${n}.jpg`)).readUInt16BE(), 0xffd8);
  }
  console.log('Four subtitle classifications and all 12 JPEG thumbnails verified');
  await page.goto('/');
  assert.equal(await page.locator('form.filters').count(), 1);
  await page.locator('form.filters').evaluate((form) => { window.filterForm = form; });
  const folders = page.getByRole('navigation', { name: 'Library folders' });
  for (const [name, folder, cards] of [['A 2', 'A', 2], ['B 2', 'B', 2], ['All folders 4', '', 4], ['A 2', 'A', 2], ['B 2', 'B', 2]]) {
    await folders.getByRole('link', { name, exact: true }).click();
    await page.waitForURL((url) => (url.searchParams.get('folder') ?? '') === folder);
    await page.waitForFunction((value) => document.querySelector('form.filters select[name=folder]')?.value === value, folder);
    await page.waitForFunction((count) => document.querySelectorAll('ul.video-grid .selectable-card').length === count, cards);
    assert.equal(await page.locator('form.filters').count(), 1);
    assert.equal(await page.locator('form.search-form').count(), 1);
    assert.equal(await page.evaluate(() => document.querySelector('form.filters') === window.filterForm), true);
    console.log(`Folder ${folder || '(all)'} · ${cards} cards · one filter form, same DOM node`);
  }
  await page.goto('/');
  await page.getByRole('heading', { name: 'Recently added' }).waitFor();
  assert.equal(await page.locator('[aria-labelledby="recent-heading"] .video-card').count(), 4);
  const randomResponse = page.waitForResponse((r) => r.url().includes('/api/videos/random'));
  await page.getByRole('button', { name: '今晚睇咩' }).click();
  const random = await (await randomResponse).json();
  assert.equal(random.watched, false);
  await page.locator('.random-card').getByRole('heading', { name: random.filename }).waitFor();
  console.log('Recently added listed four samples and random pick returned an unwatched video');

  const card = page.locator('.selectable-card .video-card').first();
  const poster = card.locator('.poster img');
  await card.hover();
  for (const n of [2, 0, 1]) {
    await page.waitForFunction((index) => document.querySelector('.selectable-card .video-card .poster img')?.getAttribute('src')?.endsWith('n=' + index), n);
  }
  await page.getByRole('heading', { name: 'Recently added' }).hover();
  assert.match(await poster.getAttribute('src'), /n=1$/);
  console.log('Hover cycled frames 2 → 0 → 1 and restored the poster on exit');

  const temporary = 'sample-library/B/acceptance-duplicate.mp4';
  await copyFile('sample-library/B/sample-none.mp4', temporary);
  try {
    const pending = scan();
    let sawRunning = false;
    for (let i = 0; i < 20 && !sawRunning; i++) {
      const progress = await json('/api/scan?progress');
      sawRunning = progress.phase === 'discovering' || progress.phase === 'scanning';
    }
    assert.equal(sawRunning, true);
    const added = await pending;
    assert.deepEqual(added.report.added, ['B/acceptance-duplicate.mp4']);
    assert.equal((await json('/api/stats')).duplicateGroups, 1);
    await page.goto('/duplicates');
    await page.getByRole('heading', { name: '2 matching files' }).waitFor();
    await page.getByRole('link', { name: 'B/acceptance-duplicate.mp4' }).waitFor();
    console.log('Scan progress was active; duplicate grouped; added report:', JSON.stringify(added.report));
  } finally {
    await unlink(temporary);
  }
  await page.goto('/health');
  await page.getByRole('heading', { name: 'Library health' }).waitFor();
  await page.getByRole('heading', { name: 'Videos per folder' }).waitFor();
  const removalResponse = page.waitForResponse((r) => r.url().endsWith('/api/scan'));
  await page.getByRole('button', { name: 'Scan', exact: true }).click();
  const removed = await (await removalResponse).json();
  assert.deepEqual(removed.report.removed, ['B/acceptance-duplicate.mp4']);
  await page.getByText('Removed (1)', { exact: true }).click();
  await page.getByText('B/acceptance-duplicate.mp4', { exact: true }).waitFor();
  assert.equal((await json('/api/stats')).duplicateGroups, 0);
  console.log('Health charts rendered; Manage scan report showed removal:', JSON.stringify(removed.report));

  await page.goto('/check-subtitles');
  assert.equal(await page.locator('figure').count(), 3);
  await page.getByRole('button', { name: 'No subtitles', exact: true }).click();
  await page.getByText('No videos need a visual check.').waitFor();
  await scan();
  assert.equal((await json(detail(unchecked.id))).subtitleOverride, 'no-subtitles');
  console.log('Subtitle review saved no-subtitles and survived a rescan');

  await page.goto('/');
  for (const video of [embedded, sidecar]) {
    await page.getByRole('checkbox', { name: 'Select ' + video.filename, exact: true }).check();
  }
  await page.locator('.bulk-action select').selectOption('watched');
  await page.getByRole('button', { name: 'Apply to selected' }).click();
  await page.getByText('Updated 2 videos').waitFor();
  assert.equal((await json('/api/stats')).totalWatched, 2);
  assert.equal((await json('/api/videos/bulk-flag', 'POST', { ids: [embedded.id, sidecar.id], subtitleOverride: 'subtitled' })).updated, 2);
  console.log('Bulk UI marked two videos watched and bulk API set both overrides');

  await page.goto('/video/' + sidecar.id);
  await page.getByRole('heading', { name: 'Up Next' }).waitFor();
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
  await page.waitForFunction(() => document.querySelector('track')?.readyState === 2);
  const saving = page.waitForResponse((r) => r.url().endsWith('/position') && r.ok());
  await page.locator('video').evaluate((video) => { video.currentTime = 2; });
  assert.equal((await (await saving).json()).lastPosition, 2);
  const freshContext = await browser.newContext({ baseURL: origin });
  try {
    const fresh = await freshContext.newPage();
    await fresh.goto('/video/' + sidecar.id);
    await fresh.waitForFunction(() => Math.abs((document.querySelector('video')?.currentTime ?? 0) - 2) < 0.05);
  } finally {
    await freshContext.close();
  }
  const range = await api.get('/api/stream/' + sidecar.id, { headers: { Range: 'bytes=0-31' } });
  assert.equal(range.status(), 206);
  assert.equal((await range.body()).length, 32);
  console.log('Two-column player rendered Up Next; WebVTT, byte range, and fresh-context server resume passed');

  await page.getByRole('textbox', { name: 'Filename', exact: true }).fill('acceptance-renamed.mp4');
  await page.getByRole('button', { name: 'Rename file' }).click();
  await page.getByRole('heading', { name: 'acceptance-renamed.mp4' }).waitFor();
  await access('sample-library/A/acceptance-renamed.mp4');
  await access('sample-library/A/acceptance-renamed.srt');
  assert.equal((await scan()).added, 0);
  const renamed = await json(detail(sidecar.id));
  assert.equal(renamed.watched, true);
  assert.equal(renamed.subtitleOverride, 'subtitled');
  assert.equal(renamed.lastPosition, 2);
  await rename(sidecar.id, 'sample-sidecar.mp4');
  console.log('Rename moved the MP4 and SRT and retained the ID, flags, and saved position');

  await page.goto('/collections');
  await page.getByRole('textbox', { name: 'New collection' }).fill('Merged acceptance');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Merged acceptance' }).waitFor();
  collection = (await json('/api/collections')).find(({ name }) => name === 'Merged acceptance');
  await page.goto('/video/' + sidecar.id);
  await page.locator('.collection-picker summary').click();
  await page.getByRole('button', { name: 'Add to Merged acceptance' }).click();
  await page.getByRole('button', { name: 'Remove from Merged acceptance' }).waitFor();
  await page.goto('/collections/' + collection.id);
  await page.getByRole('link', { name: /sample-sidecar.mp4/ }).waitFor();
  await page.getByRole('button', { name: 'Remove from collection' }).click();
  await page.getByText('Add videos from the library or a video page.').waitFor();
  console.log('Created a collection and added and removed a video through the UI');

  await page.goto('/video/' + sidecar.id);
  await page.getByRole('textbox', { name: 'New tag' }).fill('Acceptance cast');
  await page.getByRole('button', { name: 'Add tag' }).click();
  await page.getByRole('button', { name: 'Remove tag Acceptance cast' }).waitFor();
  await page.locator('.video-details select').selectOption('5');
  await page.getByRole('button', { name: 'Save rating' }).click();
  await page.locator('.video-details').getByText('Saved', { exact: true }).waitFor();
  const annotated = await json(detail(sidecar.id));
  assert.deepEqual(annotated.tags, ['Acceptance cast']);
  assert.equal(annotated.rating, 5);
  assert.equal('notes' in annotated, false);
  await page.goto('/');
  await page.locator('form.filters select[name=tag]').selectOption('Acceptance cast');
  await page.locator('form.filters').getByRole('button', { name: 'Apply' }).click();
  await page.waitForURL((url) => url.searchParams.get('tag') === 'Acceptance cast');
  assert.equal(await page.locator('.selectable-card').count(), 1);
  await page.locator('.selectable-card').getByRole('link', { name: /sample-sidecar.mp4/ }).waitFor();
  console.log('Generic tag saved and filtered the library; five-star rating persisted');

  await json('/api/collections/' + collection.id + '/videos', 'POST', { videoId: sidecar.id });
  await page.goto('/health');
  const csvDownload = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Export CSV' }).click();
  const csv = await csvDownload;
  assert.equal(csv.suggestedFilename(), 'video-library.csv');
  const csvLines = (await readFile(await csv.path(), 'utf8')).trim().split(/\r?\n/);
  assert.equal(csvLines.length, 5);
  for (const video of items) assert.ok(csvLines.some((line) => line.startsWith('"' + video.filename + '",')));
  const jsonDownload = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Backup', exact: true }).click();
  const downloaded = await jsonDownload;
  const data = JSON.parse(await readFile(await downloaded.path(), 'utf8'));
  assert.equal(downloaded.suggestedFilename(), 'video-manager-backup.json');
  assert.equal(Object.keys(data.videos).length, 4);
  assert.equal(data.videos[sidecar.relativePath].watched, true);
  await flags(sidecar.id, { watched: false });
  await json(detail(sidecar.id), 'PATCH', { rating: null, tags: [] });
  await json('/api/collections/' + collection.id + '/videos', 'DELETE', { videoId: sidecar.id });
  await page.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await page.getByText('4 restored · 0 skipped').waitFor();
  const restored = await json(detail(sidecar.id));
  assert.equal(restored.watched, true);
  assert.equal(restored.rating, 5);
  assert.deepEqual(restored.tags, ['Acceptance cast']);
  assert.equal((await json('/api/collections')).find((item) => item.id === collection.id).count, 1);
  assert.deepEqual(errors, []);
  console.log('CSV downloaded with four rows; backup download and restore round-tripped watched, tag, rating, and membership; no page errors');
} finally {
  const current = await json(detail(sidecar.id));
  if (current.filename !== sidecar.filename) await rename(sidecar.id, sidecar.filename);
  await json('/api/restore.json', 'POST', backup);
  await json(detail(sidecar.id) + '/position', 'POST', { position: 0 });
  if (collection) await json('/api/collections/' + collection.id, 'DELETE');
  await browser.close();
}
```

</details>

## Final filter and service checks

```bash
for route in / '/?folder=A' '/?folder=B'; do
  count=$(curl -fsS "http://localhost:3006$route" | rg -o '<form[^>]*class="filters"[^>]*>' | wc -l)
  printf '%s filter forms=%s\n' "$route" "$count"
  test "$count" -eq 1 || exit 1
done
curl -fsS http://localhost:3006/api/stats
```

```text
/ filter forms=1
/?folder=A filter forms=1
/?folder=B filter forms=1
{"totalVideos":4,"totalSize":349310,"totalDuration":22,"counts":{"embedded":1,"sidecar":1,"named-zh":1,"none":0,"needs-visual-check":1,"subtitled":0,"no-subtitles":0},"watchedVideos":0,"totalWatched":0,"totalNeedsVisualCheck":1,"duplicateGroups":0,"folders":["A","B"],"folderCounts":[{"folder":"A","count":2},{"folder":"B","count":2}]}
```

Windows startup commands are documented in README.md. The Windows build was not exercised.
