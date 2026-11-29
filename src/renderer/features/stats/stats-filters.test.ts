import { describe, expect, it } from 'vitest';
import type { FilterCondition, FilterNode } from '../../../core/filters/filter-tree';
import { countMarks, toFilterTree } from '../library/simple-filters';
import { statsFilters, type StatsTarget } from './stats-filters';

const condition = (
  field: string,
  operator: FilterCondition['operator'],
  value: FilterCondition['value'],
): FilterCondition => ({ type: 'condition', field, operator, value });
const anyOf = (...children: FilterNode[]): FilterNode => ({ type: 'group', op: 'or', children });
const allOf = (...children: FilterNode[]): FilterNode => ({ type: 'group', op: 'and', children });

/** The tree the library applies for a row of the statistics. */
const treeOf = (target: StatsTarget) => toFilterTree(statsFilters(target));

describe('statistics to library filters', () => {
  it('finds the favorites, the replays and each format', () => {
    expect(treeOf({ type: 'favorites' })).toEqual(allOf(anyOf(condition('favorite', 'is', true))));
    expect(treeOf({ type: 'replays' })).toEqual(allOf(anyOf(condition('replay', 'is', true))));
    expect(treeOf({ type: 'format', format: 'digital' })).toEqual(
      allOf(anyOf(condition('format', 'is', 'digital'))),
    );
  });

  it('finds a status, and "no status" as a status of its own', () => {
    expect(treeOf({ type: 'status', status: 'abandoned' })).toEqual(
      allOf(anyOf(condition('status', 'is', 'abandoned'))),
    );
    expect(treeOf({ type: 'status', status: 'none' })).toEqual(
      allOf(anyOf(condition('status', 'isEmpty', null))),
    );
  });

  it('finds exactly one rating, or the unrated items', () => {
    expect(treeOf({ type: 'rating', rating: 7 })).toEqual(
      allOf(anyOf(allOf(condition('rating', 'gte', 7), condition('rating', 'lte', 7)))),
    );
    expect(treeOf({ type: 'rating', rating: null })).toEqual(
      allOf(anyOf(condition('rating', 'isEmpty', null))),
    );
  });

  it('finds the items completed in a year', () => {
    expect(treeOf({ type: 'finishedIn', year: 2025 })).toEqual(
      allOf(
        anyOf(condition('status', 'is', 'completed')),
        allOf(condition('finishedYear', 'gte', 2025), condition('finishedYear', 'lte', 2025)),
      ),
    );
  });

  it('finds a genre and one of "my platforms" by their ids', () => {
    expect(treeOf({ type: 'genre', id: 12 })).toEqual(allOf(anyOf(condition('genre', 'is', 12))));
    expect(treeOf({ type: 'platform', id: 3 })).toEqual(
      allOf(anyOf(condition('owned_on', 'is', 3))),
    );
  });

  it('counts each filter as the panel would', () => {
    expect(countMarks(statsFilters({ type: 'favorites' }))).toBe(1);
    expect(countMarks(statsFilters({ type: 'rating', rating: 4 }))).toBe(2);
    expect(countMarks(statsFilters({ type: 'finishedIn', year: 2021 }))).toBe(3);
  });
});
