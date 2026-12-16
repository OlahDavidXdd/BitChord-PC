import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseTrackPage, parseSearchTracks, parseCanvas } from '../../extension/lib/spotify';

function fixture(name: string) {
  return JSON.parse(readFileSync(new URL(`../../fixtures/spotify/${name}.json`, import.meta.url), 'utf8'));
}

it('reads playlist tracks and search hits from recorded Spotify responses', () => {
  const page = parseTrackPage(fixture('fetch-playlist'));
  expect(page.items.length).toBeGreaterThan(0);
  expect(page.raw).toBeGreaterThanOrEqual(page.items.length);
  expect(parseSearchTracks(fixture('search-tracks')).length).toBeGreaterThan(0);
});

it('handles a missing Spotify canvas', () => {
  expect(parseCanvas(fixture('canvas-anonymous'))).toBeNull();
});
