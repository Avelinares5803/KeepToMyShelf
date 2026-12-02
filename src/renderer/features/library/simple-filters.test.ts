import { describe, expect, it } from 'vitest';
import { validateFilter } from '../../../core/filters/filter-tree';
import type { ItemFilterValues } from '../../../shared/items';
import {
  countMarks,
  isInvalidBound,
  isInvalidRatingRange,
  NO_SIMPLE_FILTERS,
  parseBound,
  toFilterTree,
  toggled,
  withoutMissingValues,
  type SimpleFilters,
} from './simple-filters';

const valuesOf = (
  roles: ItemFilterValues['roles'],
  collections: ItemFilterValues['collections'] = [],
  performers: ItemFilterValues['performers'] = [],
): ItemFilterValues => ({ roles, ranges: {}, collections, performers });
const filters = (change: Partial<SimpleFilters>): SimpleFilters => ({
  ...NO_SIMPLE_FILTERS,
  ...change,
});
const is = (field: string, value: string | number | boolean) => ({
  type: 'condition',
  field,
  operator: 'is',
  value,
});
const or = (...children: object[]) => ({ type: 'group', op: 'or', children });
const and = (...children: object[]) => ({ type: 'group', op: 'and', children });

describe('toFilterTree', () => {
  it('means nothing when nothing is marked', () => {
    expect(toFilterTree(NO_SIMPLE_FILTERS)).toBeUndefined();
    expect(toFilterTree(filters({ roles: { genre: [] } }))).toBeUndefined();
  });

  it('uses OR inside an attribute', () => {
    expect(toFilterTree(filters({ roles: { genre: [1, 2] } }))).toEqual(
      and(or(is('genre', 1), is('genre', 2))),
    );
  });

  it('uses AND between attributes', () => {
    expect(toFilterTree(filters({ status: ['completed'], roles: { tag: [7] } }))).toEqual(
      and(or(is('status', 'completed')), or(is('tag', 7))),
    );
  });

  it('treats each role apart, even with the same catalog', () => {
    expect(toFilterTree(filters({ roles: { owned_on: [3], released_on: [4] } }))).toEqual(
      and(or(is('owned_on', 3)), or(is('released_on', 4))),
    );
  });

  it('keeps "at least" and "not rated" as alternatives of one attribute', () => {
    expect(toFilterTree(filters({ minRating: 8, unrated: true }))).toEqual(
      and(
        or(
          { type: 'condition', field: 'rating', operator: 'gte', value: 8 },
          { type: 'condition', field: 'rating', operator: 'isEmpty', value: null },
        ),
      ),
    );
  });

  it('keeps "at least" and "at most" together (AND), and "not rated" as their alternative', () => {
    const rating = (operator: 'gte' | 'lte', value: number) => ({
      type: 'condition',
      field: 'rating',
      operator,
      value,
    });
    expect(toFilterTree(filters({ maxRating: 4 }))).toEqual(and(or(rating('lte', 4))));
    // The same in both: exactly that rating.
    expect(toFilterTree(filters({ minRating: 6, maxRating: 6 }))).toEqual(
      and(or(and(rating('gte', 6), rating('lte', 6)))),
    );
    expect(toFilterTree(filters({ minRating: 4, maxRating: 8, unrated: true }))).toEqual(
      and(
        or(and(rating('gte', 4), rating('lte', 8)), {
          type: 'condition',
          field: 'rating',
          operator: 'isEmpty',
          value: null,
        }),
      ),
    );
  });

  it('keeps "no status" as one more option of the status (OR)', () => {
    const noStatus = { type: 'condition', field: 'status', operator: 'isEmpty', value: null };
    expect(toFilterTree(filters({ noStatus: true }))).toEqual(and(or(noStatus)));
    expect(toFilterTree(filters({ status: ['in_progress'], noStatus: true }))).toEqual(
      and(or(is('status', 'in_progress'), noStatus)),
    );
  });

  it('turns the yes/no marks into rules only when marked', () => {
    expect(toFilterTree(filters({ favorite: true, replay: true }))).toEqual(
      and(or(is('favorite', true)), or(is('replay', true))),
    );
  });

  it('keeps both bounds of a range (AND), each one only if it is a valid number', () => {
    const bound = (operator: 'gte' | 'lte', value: number) => ({
      type: 'condition',
      field: 'releaseYear',
      operator,
      value,
    });
    expect(
      toFilterTree(filters({ ranges: { releaseYear: { from: '1990', to: '1999' } } })),
    ).toEqual(and(and(bound('gte', 1990), bound('lte', 1999))));
    expect(toFilterTree(filters({ ranges: { releaseYear: { from: '', to: ' 1999 ' } } }))).toEqual(
      and(and(bound('lte', 1999))),
    );
    // Year 0, decimals, signs and letters do not apply, and neither does an empty range.
    for (const text of ['0', '19.5', '-5', '1e3', 'abc', '']) {
      expect(
        toFilterTree(filters({ ranges: { releaseYear: { from: text, to: '' } } })),
      ).toBeUndefined();
    }
  });

  it('uses OR between collections, and AND with the other attributes', () => {
    expect(toFilterTree(filters({ favorite: true, collections: [4, 5] }))).toEqual(
      and(or(is('favorite', true)), or(is('collection', 4), is('collection', 5))),
    );
  });

  it('builds what the engine accepts, with every kind of mark', () => {
    const tree = toFilterTree({
      favorite: true,
      replay: true,
      status: ['completed', 'abandoned'],
      noStatus: true,
      format: ['physical', 'digital'],
      releaseFormat: [],
      noReleaseFormat: false,
      minRating: 8,
      maxRating: 10,
      unrated: true,
      roles: { genre: [1], owned_on: [2] },
      performers: [],
      ranges: {
        releaseYear: { from: '1990', to: '2000' },
        finishedYear: { from: '2020', to: '2025' },
        hoursPlayed: { from: '0', to: '' },
      },
      collections: [3],
    });
    expect(validateFilter('game', tree!)).not.toBeNull();
  });

  it('uses OR between release formats and "not set", and builds what the engine accepts', () => {
    const tree = toFilterTree(
      filters({
        releaseFormat: ['tv', 'ova'],
        noReleaseFormat: true,
        roles: { studio: [1], demographic: [2], source_work: [3] },
        performers: [8, 9],
        ranges: { season: { from: '2', to: '2' } },
      }),
    );
    expect(tree).toEqual(
      and(
        or(is('releaseFormat', 'tv'), is('releaseFormat', 'ova'), {
          type: 'condition',
          field: 'releaseFormat',
          operator: 'isEmpty',
          value: null,
        }),
        or(is('studio', 1)),
        or(is('demographic', 2)),
        or(is('source_work', 3)),
        or(is('performer', 8), is('performer', 9)),
        and(
          { type: 'condition', field: 'season', operator: 'gte', value: 2 },
          { type: 'condition', field: 'season', operator: 'lte', value: 2 },
        ),
      ),
    );
    expect(validateFilter('anime', tree!)).not.toBeNull();
  });
});

describe('isInvalidRatingRange', () => {
  it('is true only when "at least" is above "at most"', () => {
    expect(isInvalidRatingRange(filters({ minRating: 8, maxRating: 4 }))).toBe(true);
    expect(isInvalidRatingRange(filters({ minRating: 6, maxRating: 6 }))).toBe(false);
    expect(isInvalidRatingRange(filters({ minRating: 8 }))).toBe(false);
    expect(isInvalidRatingRange(filters({ maxRating: 2 }))).toBe(false);
  });
});

describe('parseBound and isInvalidBound', () => {
  it('take whole numbers that the measure can have', () => {
    expect(parseBound('hoursPlayed', '0')).toBe(0);
    expect(parseBound('releaseYear', '0')).toBeNull();
    expect(parseBound('seasons', '100001')).toBeNull();
    expect(isInvalidBound('releaseYear', '0')).toBe(true);
    expect(isInvalidBound('releaseYear', '  ')).toBe(false);
    expect(isInvalidBound('releaseYear', '1995')).toBe(false);
  });
});

describe('countMarks', () => {
  it('counts every mark, and each bound of a range that applies', () => {
    expect(countMarks(NO_SIMPLE_FILTERS)).toBe(0);
    expect(
      countMarks({
        favorite: true,
        replay: false,
        status: ['completed', 'abandoned'],
        noStatus: true,
        format: ['digital'],
        releaseFormat: ['tv'],
        noReleaseFormat: true,
        minRating: 8,
        maxRating: 10,
        unrated: true,
        roles: { genre: [1, 2], tag: [3] },
        performers: [6],
        ranges: { releaseYear: { from: '1990', to: '1999' }, hoursPlayed: { from: 'x', to: '' } },
        collections: [4, 5],
      }),
    ).toBe(18);
  });
});

describe('toggled', () => {
  it('adds what is missing and takes out what is there', () => {
    expect(toggled([1, 2], 3)).toEqual([1, 2, 3]);
    expect(toggled([1, 2], 1)).toEqual([2]);
  });
});

describe('withoutMissingValues', () => {
  const genre = (id: number) => ({ id, name: `Género ${id}`, aliases: [] });

  it('takes out marks of values that no item uses', () => {
    const current = filters({ favorite: true, roles: { genre: [1, 2], tag: [9] } });
    expect(withoutMissingValues(current, valuesOf({ genre: [genre(1)] }))).toEqual(
      filters({ favorite: true, roles: { genre: [1] } }),
    );
  });

  it('takes out collections deleted or left without items of the library', () => {
    const collection = (id: number) => ({ id, name: `Colección ${id}`, aliases: [] });
    const current = filters({ roles: { genre: [1] }, collections: [4, 5] });
    expect(withoutMissingValues(current, valuesOf({ genre: [genre(1)] }, [collection(5)]))).toEqual(
      filters({ roles: { genre: [1] }, collections: [5] }),
    );
  });

  it('takes out people who no longer perform any song of the library', () => {
    const person = (id: number) => ({ id, name: `Persona ${id}`, aliases: [] });
    const current = filters({ performers: [6, 7] });
    expect(withoutMissingValues(current, valuesOf({}, [], [person(7)]))).toEqual(
      filters({ performers: [7] }),
    );
    const kept = filters({ performers: [7] });
    expect(withoutMissingValues(kept, valuesOf({}, [], [person(7)]))).toBe(kept);
  });

  it('returns the same object when nothing is missing', () => {
    const current = filters({ roles: { genre: [1] }, collections: [4] });
    expect(
      withoutMissingValues(
        current,
        valuesOf({ genre: [genre(1)] }, [{ id: 4, name: 'Favoritos', aliases: [] }]),
      ),
    ).toBe(current);
    expect(withoutMissingValues(NO_SIMPLE_FILTERS, valuesOf({}))).toBe(NO_SIMPLE_FILTERS);
  });

  it('keeps what is typed in the ranges, which remains in sight to undo', () => {
    const current = filters({ ranges: { seasons: { from: '2', to: '' } } });
    expect(withoutMissingValues(current, valuesOf({}))).toBe(current);
  });
});
