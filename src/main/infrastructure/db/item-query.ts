import {
  DummyDriver,
  Kysely,
  sql,
  SqliteAdapter,
  SqliteIntrospector,
  SqliteQueryCompiler,
  type CompiledQuery,
  type Expression,
  type ExpressionBuilder,
  type SqlBool,
} from 'kysely';
import type { ItemRole } from '../../../core/catalogs/catalogs';
import {
  filterFieldFor,
  type ItemFlagColumn,
  type NumberMeasure,
} from '../../../core/filters/filter-fields';
import type { FilterCondition, FilterNode } from '../../../core/filters/filter-tree';
import { DEFAULT_ITEM_SORT, type ItemSort } from '../../../core/filters/item-sort';
import { normalizeForSearch } from '../../../core/text/normalize';
import type { ItemKind } from '../../../shared/content';

/** The tables and columns the library query reads. */
interface LibrarySchema {
  item: {
    id: number;
    kind: string;
    title: string | null;
    title_norm: string | null;
    placeholder_no: number | null;
    is_favorite: number;
    is_replay: number;
    owns_physical: number;
    owns_digital: number;
    rating: number | null;
    status: string | null;
    release_format: string | null;
    started_on: string | null;
    finished_on: string | null;
    season_from: number | null;
    season_to: number | null;
    created_at: string;
    deleted_at: string | null;
    cover_media_id: number | null;
  };
  item_entry: { item_id: number; entry_id: number; role: ItemRole };
  item_alt_title: { item_id: number; title_norm: string };
  item_release: { item_id: number; date: string };
  media_file: { id: number; sha256: string; width: number | null; height: number | null };
  collection_item: { collection_id: number; item_id: number; added_at: string };
  item_song: { id: number; item_id: number };
  item_song_performer: { song_id: number; entry_id: number };
}

type ItemExpressions = ExpressionBuilder<LibrarySchema, 'item'>;

export interface ItemSearch {
  readonly text: string;
  /** "Untitled" in the UI language, which only the UI knows. Items without a title match it. */
  readonly untitledLabel: string;
}

export interface ItemListOptions {
  readonly search?: ItemSearch | undefined;
  /** Must have passed validateFilter for the same kind; only with a kind. */
  readonly filter?: FilterNode | null | undefined;
  readonly sort?: ItemSort | undefined;
  /** Only the items of this collection. */
  readonly collectionId?: number | undefined;
}

// Kysely only writes the SQL here: better-sqlite3 runs it, because Kysely's own execution is
// asynchronous and the services are synchronous. That is why the driver does nothing.
const builder = new Kysely<LibrarySchema>({
  dialect: {
    createAdapter: () => new SqliteAdapter(),
    createDriver: () => new DummyDriver(),
    createIntrospector: (db) => new SqliteIntrospector(db),
    createQueryCompiler: () => new SqliteQueryCompiler(),
  },
});

/** Escapes what LIKE treats as wildcards, so "100%" means exactly that. */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

const flagEquals = (eb: ItemExpressions, column: ItemFlagColumn, value: boolean) =>
  eb(`item.${column}`, '=', value ? 1 : 0);

function conditionExpression(
  eb: ItemExpressions,
  kind: ItemKind,
  condition: FilterCondition,
): Expression<SqlBool> {
  const { operator, value } = condition;
  const source = filterFieldFor(kind, condition.field)?.source;
  if (source === undefined) throw new Error(`Filter field not validated: ${condition.field}`);

  switch (source.type) {
    case 'role': {
      // EXISTS per condition: "genre is RPG AND genre is Action" means the item has both.
      const related = eb.exists(
        eb
          .selectFrom('item_entry')
          .select('item_entry.item_id')
          .whereRef('item_entry.item_id', '=', 'item.id')
          .where('item_entry.role', '=', source.role)
          .where('item_entry.entry_id', '=', value as number),
      );
      return operator === 'is' ? related : eb.not(related);
    }
    case 'choice': {
      const column = `item.${source.column}` as const;
      if (operator === 'isEmpty') return eb(column, 'is', null);
      // An item without a value "is not" any of them, but != alone would leave it out.
      return operator === 'is'
        ? eb(column, '=', value as string)
        : eb.or([eb(column, '!=', value as string), eb(column, 'is', null)]);
    }
    case 'flag':
      return flagEquals(eb, source.column, value as boolean);
    case 'flags':
      return flagEquals(eb, source.columns[value as string]!, operator === 'is');
    case 'rating':
      if (operator === 'isEmpty') return eb('item.rating', 'is', null);
      return eb('item.rating', operator === 'gte' ? '>=' : '<=', value as number);
    case 'number': {
      const { low, high } = measureBounds(source.measure);
      if (operator === 'isEmpty') return sql<SqlBool>`${low} IS NULL`;
      // Hours are whole in the filter and minutes in the item: "at most 11" takes 10:30.
      const limit = source.measure === 'hoursPlayed' ? (value as number) * 60 : (value as number);
      // NULL never compares, so items without the number are left out, as with the rating.
      return operator === 'gte'
        ? sql<SqlBool>`${high} >= ${limit}`
        : sql<SqlBool>`${low} <= ${limit}`;
    }
    case 'collection': {
      // As with roles, "in A AND in B" means the item is in both.
      const member = inCollection(eb, value as number);
      return operator === 'is' ? member : eb.not(member);
    }
    case 'performer': {
      // As with roles: "performer is A AND performer is B" means both sing in the item,
      // in the same song or in different ones.
      const sings = eb.exists(
        eb
          .selectFrom('item_song')
          .innerJoin('item_song_performer', 'item_song_performer.song_id', 'item_song.id')
          .select('item_song.item_id')
          .whereRef('item_song.item_id', '=', 'item.id')
          .where('item_song_performer.entry_id', '=', value as number),
      );
      return operator === 'is' ? sings : eb.not(sings);
    }
  }
}

function inCollection(eb: ItemExpressions, collectionId: number): Expression<SqlBool> {
  return eb.exists(
    eb
      .selectFrom('collection_item')
      .select('collection_item.item_id')
      .whereRef('collection_item.item_id', '=', 'item.id')
      .where('collection_item.collection_id', '=', collectionId),
  );
}

/**
 * The lowest and highest number of `measure` among the library's items of `kind`, without the
 * trash. Both are NULL when no item has it. Hours come in minutes, as stored.
 */
export function buildMeasureRangeQuery(kind: ItemKind, measure: NumberMeasure): CompiledQuery {
  const { low, high } = measureBounds(measure);
  return builder
    .selectFrom('item')
    .select([sql<number | null>`MIN(${low})`.as('min'), sql<number | null>`MAX(${high})`.as('max')])
    .where('item.kind', '=', kind)
    .where('item.deleted_at', 'is', null)
    .compile();
}

/**
 * What "at least" (`high`) and "at most" (`low`) compare for each measure, NULL when the item
 * does not have it. Most measures are one number; a range of seasons compares its last season
 * with "at least" and its first with "at most", so both together find the ranges that overlap.
 */
function measureBounds(measure: NumberMeasure): {
  low: Expression<number | null>;
  high: Expression<number | null>;
} {
  if (measure === 'season') {
    // One season is stored without an end (see the item table).
    return {
      low: sql.ref('item.season_from'),
      high: sql`COALESCE(item.season_to, item.season_from)`,
    };
  }
  const measured = measureExpression(measure);
  return { low: measured, high: measured };
}

/** The number each single-number measure filters by, NULL when the item does not have it. */
function measureExpression(measure: Exclude<NumberMeasure, 'season'>): Expression<number | null> {
  switch (measure) {
    case 'releaseYear':
      // The earliest release, as the sort by release date. Dates start with their 4-digit year.
      return sql`(SELECT CAST(substr(MIN(item_release.date), 1, 4) AS INTEGER)
        FROM item_release WHERE item_release.item_id = item.id)`;
    case 'finishedYear':
      // As "Finished by year" in the statistics: only dates that start with a 4-digit year,
      // so an unknown end date ('unknown') has no year, like an empty one.
      return sql`(CASE WHEN item.finished_on GLOB '[0-9][0-9][0-9][0-9]*'
        THEN CAST(substr(item.finished_on, 1, 4) AS INTEGER) END)`;
    case 'hoursPlayed':
      return sql.ref('item.minutes_played');
    case 'seasons':
      // Not every series has a row of details: without one, it has no seasons to compare.
      return sql`(SELECT series_details.seasons_count
        FROM series_details WHERE series_details.item_id = item.id)`;
  }
}

function filterExpression(
  eb: ItemExpressions,
  kind: ItemKind,
  node: FilterNode,
): Expression<SqlBool> {
  if (node.type === 'condition') return conditionExpression(eb, kind, node);
  const children = node.children.map((child) => filterExpression(eb, kind, child));
  return node.op === 'and' ? eb.and(children) : eb.or(children);
}

function searchExpression(eb: ItemExpressions, text: string, label: string): Expression<SqlBool> {
  const pattern = likePattern(text);
  const shownAs = `${normalizeForSearch(label)} `;
  return eb.or([
    sql<SqlBool>`item.title_norm LIKE ${pattern} ESCAPE '\\'`,
    eb.exists(
      eb
        .selectFrom('item_alt_title')
        .select('item_alt_title.item_id')
        .whereRef('item_alt_title.item_id', '=', 'item.id')
        .where(sql<SqlBool>`item_alt_title.title_norm LIKE ${pattern} ESCAPE '\\'`),
    ),
    // Only items without a title have a number, so the rest never match here.
    sql<SqlBool>`(${shownAs} || item.placeholder_no) LIKE ${pattern} ESCAPE '\\'`,
  ]);
}

/**
 * The library's items of one kind (or of every kind when `kind` is null), without those in
 * the trash, optionally only those of a collection. Whatever the direction, items with nothing
 * to sort by go last: untitled, not rated, without a date or with an unknown one. Items that
 * tie follow the title order, so the result is always the same.
 */
export function buildItemListQuery(kind: ItemKind | null, options: ItemListOptions): CompiledQuery {
  const { search, filter, sort = DEFAULT_ITEM_SORT, collectionId } = options;
  const text = search ? normalizeForSearch(search.text) : '';
  const { direction } = sort;
  // Filter fields depend on the kind: without one, there is no field to check them against.
  if (filter != null && kind === null) throw new Error('A filter needs an item kind');
  // Only an item of a collection has a date when it was added to it.
  if (sort.field === 'addedToCollection' && collectionId === undefined) {
    throw new Error('Sorting by the date added to a collection needs a collection');
  }

  const sorted = builder
    .selectFrom('item')
    .leftJoin('media_file as cover', 'cover.id', 'item.cover_media_id')
    .select([
      'item.id',
      'item.kind',
      'item.title',
      'item.placeholder_no',
      'item.is_favorite',
      'item.rating',
      'item.status',
      'item.deleted_at',
      'cover.sha256 as cover_sha256',
      'cover.width as cover_width',
      'cover.height as cover_height',
    ])
    .$if(kind !== null, (query) => query.where('item.kind', '=', kind!))
    .where('item.deleted_at', 'is', null)
    .$if(collectionId !== undefined, (query) =>
      query.where((eb) => inCollection(eb, collectionId!)),
    )
    .$if(text.length > 0, (query) =>
      query.where((eb) => searchExpression(eb, text, search!.untitledLabel)),
    )
    .$if(filter != null, (query) => query.where((eb) => filterExpression(eb, kind!, filter!)))
    .orderBy(sortExpression(sort, collectionId), (order) =>
      direction === 'asc' ? order.asc().nullsLast() : order.desc().nullsLast(),
    );

  // Sorting by title already starts with the title; only its tie-breakers are left.
  const withTitle =
    sort.field === 'title'
      ? sorted
      : sorted.orderBy(sql`natural_key(item.title_norm)`, (order) => order.asc().nullsLast());
  // "Agent 007" and "Agent 7" share a natural key; the plain text decides between them.
  return withTitle
    .orderBy('item.title_norm')
    .orderBy('item.placeholder_no')
    .orderBy('item.id')
    .compile();
}

function sortExpression(sort: ItemSort, collectionId: number | undefined): Expression<unknown> {
  switch (sort.field) {
    case 'title':
      // Numbers by value (see NATURAL_KEY in connection.ts): "Halo 2" before "Halo 10".
      return sql`natural_key(item.title_norm)`;
    case 'addedToCollection':
      return sql`(SELECT collection_item.added_at FROM collection_item
        WHERE collection_item.collection_id = ${collectionId!}
          AND collection_item.item_id = item.id)`;
    case 'createdAt':
      return sql.ref('item.created_at');
    case 'rating':
      return sql.ref('item.rating');
    case 'releaseDate':
      return sql`(SELECT MIN(item_release.date) FROM item_release WHERE item_release.item_id = item.id)`;
    case 'startedOn':
      return sql`NULLIF(item.started_on, 'unknown')`;
    case 'finishedOn':
      return sql`NULLIF(item.finished_on, 'unknown')`;
  }
}
