import type { ItemStatus } from '../../../core/items/item-draft';
import {
  NO_SIMPLE_FILTERS,
  type FormatOption,
  type SimpleFilters,
} from '../library/simple-filters';

/** A row or figure of the statistics that opens the library with the items it counts. */
export type StatsTarget =
  | { readonly type: 'favorites' }
  | { readonly type: 'replays' }
  | { readonly type: 'format'; readonly format: FormatOption }
  | { readonly type: 'status'; readonly status: ItemStatus | 'none' }
  /** A stored rating (half stars, 1..10), or null for the unrated items. */
  | { readonly type: 'rating'; readonly rating: number | null }
  | { readonly type: 'finishedIn'; readonly year: number }
  | { readonly type: 'genre'; readonly id: number }
  | { readonly type: 'platform'; readonly id: number };

/**
 * The simple filters that find exactly the items a row of the statistics counts, with the same
 * rules: no status is a status of its own, and the items finished in a year are those completed
 * whose end date is of that year.
 */
export function statsFilters(target: StatsTarget): SimpleFilters {
  switch (target.type) {
    case 'favorites':
      return { ...NO_SIMPLE_FILTERS, favorite: true };
    case 'replays':
      return { ...NO_SIMPLE_FILTERS, replay: true };
    case 'format':
      return { ...NO_SIMPLE_FILTERS, format: [target.format] };
    case 'status':
      return target.status === 'none'
        ? { ...NO_SIMPLE_FILTERS, noStatus: true }
        : { ...NO_SIMPLE_FILTERS, status: [target.status] };
    case 'rating':
      return target.rating === null
        ? { ...NO_SIMPLE_FILTERS, unrated: true }
        : { ...NO_SIMPLE_FILTERS, minRating: target.rating, maxRating: target.rating };
    case 'finishedIn': {
      const year = String(target.year);
      return {
        ...NO_SIMPLE_FILTERS,
        status: ['completed'],
        ranges: { finishedYear: { from: year, to: year } },
      };
    }
    case 'genre':
      return { ...NO_SIMPLE_FILTERS, roles: { genre: [target.id] } };
    case 'platform':
      return { ...NO_SIMPLE_FILTERS, roles: { owned_on: [target.id] } };
  }
}
