// Run after build:app on Windows or Linux with FFmpeg on PATH.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { inspect } = createRequire(import.meta.url)('../out/bitchord_core.node');
const dir = mkdtempSync(join(tmpdir(), 'bitchord-'));
const cover = fileURLToPath(new URL('../build/icon.png', import.meta.url));
try {
  for (const ext of ['flac', 'm4a']) {
    const path = join(dir, '音楽.' + ext);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=d=2', '-i', cover,
      '-disposition:v', 'attached_pic', '-c:v', 'copy', '-metadata', 'title=Title',
      '-metadata', 'artist=Artist', '-metadata', 'album=Album', path]);
    const tags = await inspect(path, false);
    assert.deepEqual(tags, { title: 'Title', artist: 'Artist', album: 'Album', durationSec: 2, hasCover: true });
    const image = await inspect(path, true);
    assert.equal(image.mime, 'image/png');
    assert.deepEqual(image.bytes, readFileSync(cover));
  }
  await assert.rejects(inspect(join(dir, 'missing.flac'), false));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
