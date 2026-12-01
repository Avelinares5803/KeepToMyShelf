/** The kinds of items, matching `item.kind` in the library database, in the order shown. */
export const ITEM_KINDS = ['game', 'movie', 'series', 'anime'] as const;

export type ItemKind = (typeof ITEM_KINDS)[number];
