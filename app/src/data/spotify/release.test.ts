import { expect, it, vi } from 'vitest';
import { searchSongs } from '../music/api';
import { fetchSpotifyPlaylists, fetchSpotifyTracks, matchToYouTube, pendingTrack } from './api';

const call = vi.hoisted(() => vi.fn());
vi.mock('@/extension/bridge', () => ({ getBridge: () => ({ call }) }));
vi.mock('@/data/music/api', () => ({ searchSongs: vi.fn() }));

const song = { id: 'one', title: 'Example', artist: 'Artist', durationMs: 180000, imageUrl: null, album: 'Test' };

it('pages the Spotify library and tracks using the bridge', async () => {
  call.mockResolvedValueOnce({ items: [{ id: 'one' }], raw: 1, total: 2 })
    .mockResolvedValueOnce({ items: [{ id: 'two' }], raw: 1, total: 2 });
  expect(await fetchSpotifyPlaylists()).toHaveLength(2);
  expect(call.mock.calls[1]?.[1].offset).toBe(1);
  call.mockResolvedValueOnce({ items: [song], total: 1, raw: 1 });
  expect(await fetchSpotifyTracks('one', vi.fn())).toEqual([song]);
});

it('selects the matching YouTube track even when it ranks second', async () => {
  const track = pendingTrack(song);
  vi.mocked(searchSongs).mockResolvedValueOnce([
    { ...track, title: 'Unrelated', artists: [], videoId: 'wrong' },
    { ...track, videoId: 'right' },
  ]);
  expect((await matchToYouTube(song))?.videoId).toBe('right');
});
