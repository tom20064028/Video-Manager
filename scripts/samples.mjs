import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const library = 'sample-library';
const cue = '1\n00:00:00,500 --> 00:00:03,000\nVideo Manager sample subtitle\n';
mkdirSync(path.join(library, 'A'), { recursive: true });
mkdirSync(path.join(library, 'B'), { recursive: true });
writeFileSync(path.join(library, 'A', 'sample-sidecar.srt'), cue);
const staging = mkdtempSync(path.join(library, '.generate-'));
const subtitle = path.join(staging, 'embedded.srt');
writeFileSync(subtitle, cue);

try {
  for (const [file, seconds, frequency, embedded] of [
    ['A/sample-embedded.mp4', 4, 440, true],
    ['A/sample-sidecar.mp4', 5, 520, false],
    ['B/sample-zh_zh.mp4', 6, 600, false],
    ['B/sample-none.mp4', 7, 680, false],
  ]) {
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=24',
      '-f', 'lavfi', '-i', `sine=frequency=${frequency}:sample_rate=44100`,
      ...(embedded ? ['-i', subtitle] : []),
      '-t', String(seconds), '-map', '0:v:0', '-map', '1:a:0',
      ...(embedded ? ['-map', '2:s:0', '-c:s', 'mov_text'] : []),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-threads', '2',
      '-c:a', 'aac', '-movflags', '+faststart', path.join(library, file),
    ], { stdio: 'inherit', windowsHide: true });
    console.log('Generated ' + file);
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}
