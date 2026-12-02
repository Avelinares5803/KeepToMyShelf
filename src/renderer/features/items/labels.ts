import type { TFunction } from 'i18next';
import type { ItemRole } from '../../../core/catalogs/catalogs';
import type { NumberMeasure } from '../../../core/filters/filter-fields';
import type { ItemStatus } from '../../../core/items/item-draft';
import type { SongType } from '../../../core/items/item-songs';
import type { ItemKind } from '../../../shared/content';

/**
 * The group of translations each kind takes its wording from. Spanish adjectives agree in
 * gender ("videojuego terminado", "película/serie terminada", "anime terminado"), and anime
 * is watched like movies and series but aired rather than premiered.
 */
const WORDING: Readonly<Record<ItemKind, 'game' | 'screen' | 'anime'>> = {
  game: 'game',
  movie: 'screen',
  series: 'screen',
  anime: 'anime',
};

const grammar = (kind: ItemKind) => WORDING[kind];

export const statusLabel = (t: TFunction, kind: ItemKind, status: ItemStatus) =>
  t(`items.status.${grammar(kind)}.${status}`);

/** "Replayed" for games, "Rewatched" for movies and series. */
export const replayLabel = (t: TFunction, kind: ItemKind) => t(`items.replay.${grammar(kind)}`);

/** The same, for a filter that shows several: "Replayed", "Rewatched". */
export const replayPluralLabel = (t: TFunction, kind: ItemKind) =>
  t(`library.filters.replay.${grammar(kind)}`);

/** Its opposite, for the advanced filters: "Not replayed", "Not rewatched". */
export const notReplayPluralLabel = (t: TFunction, kind: ItemKind) =>
  t(`library.advanced.notReplay.${grammar(kind)}`);

/** "Play dates" for games, "Watch dates" for movies and series. */
export const datesLabel = (t: TFunction, kind: ItemKind) => t(`items.dates.${grammar(kind)}`);

/** "Release dates" for games, "Premiere dates" for movies and series, "Air dates" for anime. */
export const releasesLabel = (t: TFunction, kind: ItemKind) => t(`items.releases.${grammar(kind)}`);

/** Name of a number the filters offer: "Release year" for games, "Premiere year" for the rest. */
export function measureLabel(t: TFunction, kind: ItemKind, measure: NumberMeasure): string {
  switch (measure) {
    case 'releaseYear':
      return t(`library.filters.releaseYear.${grammar(kind)}`);
    case 'finishedYear':
      return t('library.filters.finishedYear');
    default:
      return t(`items.fields.${measure}`);
  }
}

/** Name of a role in the form and the detail view ("Developers", "Cast"...). */
export const roleLabel = (t: TFunction, kind: ItemKind, role: ItemRole) =>
  // The cast of an anime are its voice actors.
  kind === 'anime' && role === 'actor' ? t('items.roles.voice_actor') : t(`items.roles.${role}`);

const SCREEN_SHEET: readonly ItemRole[] = [
  'genre',
  'producer',
  'director',
  'actor',
  'composer',
  'origin_country',
];

/** A field of the "Details" section made of catalog values: a role or a list of songs. */
export type SheetField =
  | { readonly type: 'role'; readonly role: ItemRole }
  | { readonly type: 'songs'; readonly songType: SongType };

const roles = (list: readonly ItemRole[]): SheetField[] =>
  list.map((role) => ({ type: 'role', role }));

/**
 * Fields of the "Details" section of each kind made of catalog values, in the order the form
 * and the detail view show them.
 */
const SHEET_FIELDS: Readonly<Record<ItemKind, readonly SheetField[]>> = {
  game: roles(['released_on', 'genre', 'publisher', 'developer', 'composer', 'origin_country']),
  movie: roles(SCREEN_SHEET),
  series: roles(SCREEN_SHEET),
  anime: [
    ...roles([
      'genre',
      'demographic',
      'source_work',
      'original_creator',
      'studio',
      'producer',
      'director',
      'actor',
      'composer',
    ]),
    { type: 'songs', songType: 'opening' },
    { type: 'songs', songType: 'ending' },
    ...roles(['origin_country']),
  ],
};

export const sheetFields = (kind: ItemKind): readonly SheetField[] => SHEET_FIELDS[kind];

/** The roles among the fields of the "Details" section, in their order. */
export const sheetRoles = (kind: ItemKind): readonly ItemRole[] =>
  SHEET_FIELDS[kind].flatMap((field) => (field.type === 'role' ? [field.role] : []));
