import type { ItemKind } from '../../shared/content';
import { normalizeCatalogName, rolesForKind, type ItemRole } from '../catalogs/catalogs';
import { createPartialDate, type PartialDate } from '../dates/partial-date';
import { ValidationError } from '../errors';

/**
 * A catalog value chosen in the item form: one that already exists, or a new name that is
 * created when the item is saved.
 */
export type EntryRef =
  | { readonly kind: 'existing'; readonly id: number }
  | { readonly kind: 'new'; readonly name: string };

/** The values of each role, in the order chosen by the user (e.g. main cast first). */
export type ItemRelationsDraft = Readonly<Partial<Record<ItemRole, readonly EntryRef[]>>>;

/** A release date, optionally for a region. */
export interface ReleaseDraft {
  readonly region: EntryRef | null;
  readonly date: PartialDate;
}

/** Sanity limits that protect against absurd input; they are not business limits. */
export const RELATION_LIMITS = {
  valuesPerRole: 500,
  releases: 100,
} as const;

/** Cleans a reference: new names are normalized like any catalog value. */
function cleanRef(ref: EntryRef): EntryRef {
  return ref.kind === 'new' ? { kind: 'new', name: normalizeCatalogName(ref.name) } : ref;
}

const sameRef = (a: EntryRef, b: EntryRef) =>
  a.kind === 'existing'
    ? b.kind === 'existing' && a.id === b.id
    : b.kind === 'new' && a.name === b.name;

/** Cleans a list of references and drops the repeated ones, keeping the first. */
export function uniqueRefs(refs: readonly EntryRef[]): EntryRef[] {
  const unique: EntryRef[] = [];
  for (const ref of refs.map(cleanRef)) {
    if (!unique.some((other) => sameRef(other, ref))) unique.push(ref);
  }
  return unique;
}

/**
 * Validates the relations of an item of `kind`: every role must apply to the kind, and
 * repeated values in a role are dropped, keeping the first one.
 */
export function validateRelations(kind: ItemKind, raw: ItemRelationsDraft): ItemRelationsDraft {
  const allowed = rolesForKind(kind);
  const relations: Partial<Record<ItemRole, EntryRef[]>> = {};
  for (const [role, refs] of Object.entries(raw) as [ItemRole, readonly EntryRef[]][]) {
    if (refs.length === 0) continue;
    if (!allowed.includes(role)) {
      throw new ValidationError('item.role_not_allowed', `"${role}" does not apply to ${kind}`);
    }
    const unique = uniqueRefs(refs);
    if (unique.length > RELATION_LIMITS.valuesPerRole) {
      throw new ValidationError('item.too_many_values', `Too many values for "${role}"`);
    }
    relations[role] = unique;
  }
  return relations;
}

/** Rejects more release dates than the limit. */
export function assertReleaseCount(raw: readonly ReleaseDraft[]): void {
  if (raw.length > RELATION_LIMITS.releases) {
    throw new ValidationError('item.too_many_releases', 'Too many release dates');
  }
}

/** Validates one release date; it may come from outside, so the date is checked again. */
export function validateRelease({ region, date }: ReleaseDraft): ReleaseDraft {
  return {
    region: region === null ? null : cleanRef(region),
    date: createPartialDate(date.year, date.month, date.day),
  };
}

/** Validates release dates, stopping at the first error. */
export function validateReleases(raw: readonly ReleaseDraft[]): ReleaseDraft[] {
  assertReleaseCount(raw);
  return raw.map(validateRelease);
}
