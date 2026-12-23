import type { ItemKind } from '../../shared/content';
import type { ExportedItem } from '../../shared/exports';
import type { Language } from '../../shared/settings';
import { rolesForKind, type ItemRole } from '../catalogs/catalogs';
import { UNKNOWN_USAGE_DATE, toStoredUsageDate } from '../dates/usage-period';
import { formatDuration } from '../items/duration';
import type { ItemStatus, ReleaseFormat } from '../items/item-draft';
import { SONG_TYPES, type SongType } from '../items/item-songs';
import { toOwnershipFormat, type OwnershipFormat } from '../items/ownership';
import { ratingToStars } from '../items/rating';
import { formatDecimal, joinList, joinSongs, type CsvSeparator } from './csv';

/** A text in each language of the app. */
export type Label = Readonly<Record<Language, string>>;

const label = (es: string, en: string): Label => ({ es, en });

/**
 * The wording of each kind. Spanish adjectives agree in gender: "terminado" (game, anime),
 * "terminada" (movie, series); and anime is watched, but aired rather than premiered.
 */
const byKind = (kind: ItemKind, labels: Readonly<Record<ItemKind, Label>>) => labels[kind];

const ROLE_LABELS: Readonly<Record<ItemRole, Label>> = {
  franchise: label('Sagas', 'Franchises'),
  owned_on: label('Mis plataformas', 'My platforms'),
  released_on: label('Plataformas de lanzamiento', 'Release platforms'),
  genre: label('Géneros', 'Genres'),
  publisher: label('Distribuidoras', 'Publishers'),
  developer: label('Desarrolladoras', 'Developers'),
  producer: label('Productoras', 'Production companies'),
  director: label('Dirección', 'Directors'),
  actor: label('Reparto', 'Cast'),
  composer: label('Compositores', 'Composers'),
  origin_country: label('Países de origen', 'Countries of origin'),
  tag: label('Etiquetas', 'Tags'),
  demographic: label('Demografías', 'Demographics'),
  source_work: label('Obra original', 'Source work'),
  original_creator: label('Autores de la obra original', 'Original creators'),
  studio: label('Estudios de animación', 'Animation studios'),
};

/** The cast of an anime are its voice actors. */
const roleLabel = (kind: ItemKind, role: ItemRole): Label =>
  kind === 'anime' && role === 'actor'
    ? label('Actores de voz', 'Voice actors')
    : ROLE_LABELS[role];

/** The same label for every kind, except the Spanish feminine of movies and series. */
const byGender = (masculine: Label, feminine: Label): Readonly<Record<ItemKind, Label>> => ({
  game: masculine,
  movie: feminine,
  series: feminine,
  anime: masculine,
});

export function statusLabel(kind: ItemKind, status: ItemStatus): Label {
  switch (status) {
    case 'not_started':
      return label('Por empezar', 'Not started');
    case 'in_progress':
      return label('En curso', 'In progress');
    case 'completed':
      return byKind(
        kind,
        byGender(label('Terminado', 'Completed'), label('Terminada', 'Completed')),
      );
    case 'abandoned':
      return byKind(
        kind,
        byGender(label('Abandonado', 'Abandoned'), label('Abandonada', 'Abandoned')),
      );
  }
}

export const FORMAT_LABELS: Readonly<Record<OwnershipFormat, Label>> = {
  physical: label('Físico', 'Physical'),
  digital: label('Digital', 'Digital'),
  both: label('Ambos', 'Both'),
};

export const RELEASE_FORMAT_LABELS: Readonly<Record<ReleaseFormat, Label>> = {
  tv: label('Serie de TV', 'TV series'),
  movie: label('Película', 'Movie'),
  ova: label('OVA', 'OVA'),
  ona: label('ONA', 'ONA'),
  special: label('Especial', 'Special'),
};

export const SONG_LABELS: Readonly<Record<SongType, Label>> = {
  opening: label('Openings', 'Openings'),
  ending: label('Endings', 'Endings'),
};

export const BOOLEAN_LABELS = { yes: label('Sí', 'Yes'), no: label('No', 'No') } as const;

/** Of a date known to have happened, but not when. */
export const UNKNOWN_DATE_LABEL = label('Indeterminada', 'Unknown');

/** How many seasons a series has; the anime has a range instead. */
export const SEASONS_COUNT_LABEL = label('Temporadas', 'Seasons');

const PREMIERE_DATES_LABEL = label('Fechas de estreno', 'Premiere dates');

/** The column of each list of songs. */
export const SONG_COLUMNS: Readonly<Record<SongType, string>> = {
  opening: 'openings',
  ending: 'endings',
};

export interface CsvContext {
  readonly language: Language;
  readonly separator: CsvSeparator;
  /** The names of the collections the item belongs to. */
  readonly collections: readonly string[];
}

export interface CsvColumn {
  /** Names the column in code; the file shows its label. */
  readonly id: string;
  readonly label: Label;
  /**
   * Other names the import accepts: those of earlier versions, and those of the same column in
   * the files of other kinds (a CSV of series can be imported as anime).
   */
  readonly otherLabels?: readonly Label[];
  readonly value: (item: ExportedItem, context: CsvContext) => string;
}

const yesNo = (value: boolean, { language }: CsvContext) =>
  BOOLEAN_LABELS[value ? 'yes' : 'no'][language];

const count = (value: number | null) => (value === null ? '' : String(value));

const UNKNOWN_DATE = toStoredUsageDate(UNKNOWN_USAGE_DATE);

function usageDate(value: string | null, { language }: CsvContext): string {
  if (value === null) return '';
  return value === UNKNOWN_DATE ? UNKNOWN_DATE_LABEL[language] : value;
}

const twoDigits = (value: number) => String(value).padStart(2, '0');

/** The day, in local time, as the app shows it: "2026-11-25". */
function localDay(timestamp: string): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

/** The columns of the CSV file of a kind, in their order. */
export function csvColumns(kind: ItemKind): CsvColumn[] {
  const columns: CsvColumn[] = [
    { id: 'title', label: label('Título', 'Title'), value: (item) => item.title ?? '' },
    {
      id: 'alternateTitles',
      label: label('Títulos alternativos', 'Alternate titles'),
      value: (item) => joinList(item.alternateTitles),
    },
    {
      id: 'status',
      label: label('Estado', 'Status'),
      value: (item, { language }) =>
        item.status === null ? '' : statusLabel(kind, item.status)[language],
    },
    {
      id: 'isReplay',
      label: byKind(kind, {
        game: label('Rejugado', 'Replayed'),
        movie: label('Revisionada', 'Rewatched'),
        series: label('Revisionada', 'Rewatched'),
        anime: label('Revisionado', 'Rewatched'),
      }),
      ...(kind === 'anime' && { otherLabels: [label('Revisionada', 'Rewatched')] }),
      value: (item, context) => yesNo(item.isReplay, context),
    },
    {
      id: 'isFavorite',
      label: label('Favorito', 'Favorite'),
      value: (item, context) => yesNo(item.isFavorite, context),
    },
    {
      id: 'rating',
      label: label('Valoración', 'Rating'),
      value: (item, { separator }) =>
        item.rating === null ? '' : formatDecimal(ratingToStars(item.rating), separator),
    },
    {
      id: 'format',
      label: label('Formato', 'Format'),
      value: (item, { language }) => {
        const format = toOwnershipFormat(item);
        return format === null ? '' : FORMAT_LABELS[format][language];
      },
    },
    {
      id: 'startedOn',
      label: label('Inicio', 'Start'),
      value: (item, context) => usageDate(item.startedOn, context),
    },
    {
      id: 'finishedOn',
      label: label('Finalización', 'Completion'),
      otherLabels: [label('Fin', 'End')],
      value: (item, context) => usageDate(item.finishedOn, context),
    },
  ];
  if (kind === 'game') {
    columns.push({
      id: 'hoursPlayed',
      label: label('Horas jugadas', 'Hours played'),
      value: (item) => (item.minutesPlayed === null ? '' : formatDuration(item.minutesPlayed)),
    });
  }
  if (kind === 'series') {
    columns.push({
      id: 'seasons',
      label: SEASONS_COUNT_LABEL,
      value: (item) => count(item.seasonsCount),
    });
  }
  if (kind === 'anime') {
    columns.push(
      {
        id: 'releaseFormat',
        label: label('Formato de emisión', 'Release format'),
        value: (item, { language }) =>
          item.releaseFormat === null ? '' : RELEASE_FORMAT_LABELS[item.releaseFormat][language],
      },
      // Two columns, not "2-3": a spreadsheet would take that for a date.
      {
        id: 'seasonFrom',
        label: label('Temporada inicial', 'First season'),
        value: (item) => count(item.seasonFrom),
      },
      {
        id: 'seasonTo',
        label: label('Temporada final', 'Last season'),
        value: (item) => count(item.seasonTo),
      },
    );
  }
  if (kind === 'series' || kind === 'anime') {
    columns.push({
      id: 'episodes',
      label: label('Episodios', 'Episodes'),
      // Version 1.x called them "Capítulos".
      otherLabels: [label('Capítulos', 'Episodes')],
      value: (item) => count(item.episodesCount),
    });
  }
  columns.push({
    id: 'releases',
    label: byKind(kind, {
      game: label('Fechas de lanzamiento', 'Release dates'),
      movie: PREMIERE_DATES_LABEL,
      series: PREMIERE_DATES_LABEL,
      anime: label('Fechas de emisión', 'Air dates'),
    }),
    ...(kind === 'anime' && { otherLabels: [PREMIERE_DATES_LABEL] }),
    // A date has no ": ", so the last one always ends the region.
    value: (item) =>
      joinList(
        item.releases.map(({ region, date }) => (region === null ? date : `${region}: ${date}`)),
      ),
  });
  for (const role of rolesForKind(kind)) {
    columns.push({
      id: role,
      label: roleLabel(kind, role),
      ...(kind === 'anime' && role === 'actor' && { otherLabels: [ROLE_LABELS.actor] }),
      value: (item) => joinList(item.relations[role] ?? []),
    });
    // The songs go after the composers, as in the form and the detail view.
    if (kind === 'anime' && role === 'composer') {
      for (const type of SONG_TYPES) {
        columns.push({
          id: SONG_COLUMNS[type],
          label: SONG_LABELS[type],
          value: (item) => joinSongs(item.songs[type]),
        });
      }
    }
  }
  columns.push(
    {
      id: 'description',
      label: label('Descripción', 'Description'),
      value: (item) => item.description ?? '',
    },
    { id: 'notes', label: label('Notas', 'Notes'), value: (item) => item.notes ?? '' },
    {
      id: 'collections',
      label: label('Colecciones', 'Collections'),
      value: (_item, { collections }) => joinList(collections),
    },
    {
      id: 'addedOn',
      label: label('Añadido el', 'Added on'),
      value: (item) => localDay(item.createdAt),
    },
  );
  return columns;
}
