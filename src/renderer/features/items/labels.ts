import type { TFunction } from 'i18next';
import type { ItemRole } from '../../../core/catalogs/catalogs';
import type { NumberMeasure } from '../../../core/filters/filter-fields';
import type { ItemStatus } from '../../../core/items/item-draft';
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

/** Roles of the "Details" section of each kind, in the order the form and detail view show. */
const SHEET_ROLES: Readonly<Record<ItemKind, readonly ItemRole[]>> = {
  game: ['released_on', 'genre', 'publisher', 'developer', 'composer', 'origin_country'],
  movie: SCREEN_SHEET,
  series: SCREEN_SHEET,
  anime: [
    'genre',
    'demographic',
    'source_work',
    'original_creator',
    'studio',
    'producer',
    'director',
    'actor',
    'composer',
    'origin_country',
  ],
};

export const sheetRoles = (kind: ItemKind): readonly ItemRole[] => SHEET_ROLES[kind];
