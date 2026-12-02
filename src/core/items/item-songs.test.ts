import { describe, expect, it } from 'vitest';
import { checkItemDraft, EMPTY_ITEM_DRAFT, validateItemDraft } from './item-draft';
import { SONG_LIMITS, type ItemSongsDraft, type SongDraft } from './item-songs';

const withSongs = (songs: Partial<ItemSongsDraft>) => ({
  ...EMPTY_ITEM_DRAFT,
  songs: { opening: [], ending: [], ...songs },
});
const song = (title: string, ...performers: SongDraft['performers']): SongDraft => ({
  title,
  performers,
});
const errorsOf = (songs: Partial<ItemSongsDraft>, kind: 'anime' | 'series' = 'anime') => {
  const result = checkItemDraft(kind, withSongs(songs));
  return result.ok ? [] : result.errors.map(({ field, code }) => [field, code]);
};

describe('songs of an item', () => {
  it('keeps the openings and endings of an anime in order, with clean titles', () => {
    const valid = validateItemDraft(
      'anime',
      withSongs({
        opening: [song('  Gurenge ', { kind: 'existing', id: 3 }), song('Homura')],
        ending: [song('From the Edge', { kind: 'new', name: ' FictionJunction ' })],
      }),
    );
    expect(valid.songs).toEqual({
      opening: [song('Gurenge', { kind: 'existing', id: 3 }), song('Homura')],
      ending: [song('From the Edge', { kind: 'new', name: 'FictionJunction' })],
    });
  });

  it('drops repeated performers of a song, keeping the first', () => {
    const valid = validateItemDraft(
      'anime',
      withSongs({
        opening: [
          song(
            'Dúo',
            { kind: 'existing', id: 3 },
            { kind: 'new', name: 'Aimer' },
            { kind: 'existing', id: 3 },
            { kind: 'new', name: 'Aimer ' },
          ),
        ],
      }),
    );
    expect(valid.songs.opening[0]!.performers).toEqual([
      { kind: 'existing', id: 3 },
      { kind: 'new', name: 'Aimer' },
    ]);
  });

  it('accepts other kinds without songs, and rejects songs in them', () => {
    expect(validateItemDraft('series', withSongs({})).songs).toEqual({ opening: [], ending: [] });
    expect(errorsOf({ ending: [song('Fin')] }, 'series')).toEqual([
      ['songs', 'item.songs_only_for_anime'],
    ]);
  });

  it('marks the title of each song that is wrong', () => {
    expect(
      errorsOf({
        opening: [song('Bien'), song('   ')],
        ending: [song('Ma\u0000l'), song('a'.repeat(SONG_LIMITS.titleLength + 1))],
      }),
    ).toEqual([
      ['songs.opening.1.title', 'item.song_title_missing'],
      ['songs.ending.0.title', 'item.song_title_invalid_characters'],
      ['songs.ending.1.title', 'item.song_title_too_long'],
    ]);
  });

  it('rejects too many songs in a list and too many performers in a song', () => {
    const many = Array.from({ length: SONG_LIMITS.songsPerList + 1 }, (_, i) => song(`S${i}`));
    expect(errorsOf({ opening: many })).toEqual([['songs.opening', 'item.too_many_songs']]);

    const crowd = Array.from({ length: SONG_LIMITS.performersPerSong + 1 }, (_, i) => ({
      kind: 'existing' as const,
      id: i + 1,
    }));
    expect(errorsOf({ ending: [song('Coro', ...crowd)] })).toEqual([
      ['songs.ending.0.performers', 'item.too_many_performers'],
    ]);
  });

  it('marks a performer whose new name is not valid', () => {
    expect(errorsOf({ opening: [song('Op', { kind: 'new', name: '  ' })] })).toEqual([
      ['songs.opening.0.performers', 'catalog.name_empty'],
    ]);
  });
});
