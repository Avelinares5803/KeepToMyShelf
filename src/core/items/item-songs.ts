import type { ItemKind } from '../../shared/content';
import { ValidationError } from '../errors';
import type { FieldErrorCollector } from '../field-errors';
import { characterCount, cleanSingleLine } from '../text/clean-text';
import { uniqueRefs, type EntryRef } from './item-relations';

/** The two lists of songs an anime has, in the order the form and the detail view show. */
export const SONG_TYPES = ['opening', 'ending'] as const;
export type SongType = (typeof SONG_TYPES)[number];

/** A song as typed: its title and who performs it, people of the "People" catalog. */
export interface SongDraft {
  readonly title: string;
  readonly performers: readonly EntryRef[];
}

/** The openings and the endings of an item, each list in the order chosen by the user. */
export type ItemSongsDraft = Readonly<Record<SongType, readonly SongDraft[]>>;

export const NO_SONGS: ItemSongsDraft = { opening: [], ending: [] };

/** Sanity limits that protect against absurd input; they are not business limits. */
export const SONG_LIMITS = {
  titleLength: 300,
  songsPerList: 200,
  performersPerSong: 100,
} as const;

function cleanSongTitle(raw: string): string {
  const title = cleanSingleLine(raw);
  if (title === null) {
    throw new ValidationError('item.song_title_invalid_characters', 'Title has control characters');
  }
  if (title.length === 0) {
    throw new ValidationError('item.song_title_missing', 'A song needs a title');
  }
  if (characterCount(title) > SONG_LIMITS.titleLength) {
    throw new ValidationError('item.song_title_too_long', 'Title is too long');
  }
  return title;
}

function cleanPerformers(raw: readonly EntryRef[]): EntryRef[] {
  const performers = uniqueRefs(raw);
  if (performers.length > SONG_LIMITS.performersPerSong) {
    throw new ValidationError('item.too_many_performers', 'Too many performers');
  }
  return performers;
}

/**
 * Checks the songs of an item of `kind` and returns them clean, or undefined if any is not
 * valid. Only anime has songs. Errors go to `songs`, `songs.<type>` (too many songs),
 * `songs.<type>.<index>.title` and `songs.<type>.<index>.performers`.
 */
export function checkSongs(
  kind: ItemKind,
  raw: ItemSongsDraft,
  errors: FieldErrorCollector,
): ItemSongsDraft | undefined {
  if (kind !== 'anime') {
    if (SONG_TYPES.some((type) => raw[type].length > 0)) {
      errors.add('songs', 'item.songs_only_for_anime', 'Only anime has openings and endings');
      return undefined;
    }
    return NO_SONGS;
  }

  let valid = true;
  const songs: Record<SongType, SongDraft[]> = { opening: [], ending: [] };
  for (const type of SONG_TYPES) {
    const list = raw[type];
    if (list.length > SONG_LIMITS.songsPerList) {
      errors.add(`songs.${type}`, 'item.too_many_songs', `Too many songs: ${type}`);
      valid = false;
    }
    list.forEach((song, index) => {
      const field = `songs.${type}.${index}`;
      const title = errors.check(`${field}.title`, () => cleanSongTitle(song.title));
      const performers = errors.check(`${field}.performers`, () =>
        cleanPerformers(song.performers),
      );
      if (title === undefined || performers === undefined) valid = false;
      else songs[type].push({ title, performers });
    });
  }
  return valid ? songs : undefined;
}
