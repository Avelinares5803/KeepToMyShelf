import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Catalog } from '../../../src/core/catalogs/catalogs';
import { knownUsageDate, UNKNOWN_USAGE_DATE } from '../../../src/core/dates/usage-period';
import { EMPTY_ITEM_DRAFT } from '../../../src/core/items/item-draft';
import type { ItemRelationsDraft } from '../../../src/core/items/item-relations';
import type { ItemKind } from '../../../src/shared/content';
import { createProfileFixture, type ProfileFixture } from '../../support/profile-fixture';

describe('ItemService.filterValues', () => {
  let fx: ProfileFixture;
  let token: string;

  const entry = (catalog: Catalog, name: string, aliases: string[] = []) =>
    fx.catalogs.create(token, catalog, { name, aliases, scope: null }).id;
  const existing = (...ids: number[]) => ids.map((id) => ({ kind: 'existing' as const, id }));
  const item = (kind: ItemKind, title: string, relations: ItemRelationsDraft) =>
    fx.items.create(token, kind, { ...EMPTY_ITEM_DRAFT, title, relations });
  const names = (kind: ItemKind, role: 'tag' | 'owned_on' | 'released_on') =>
    fx.items.filterValues(token, kind).roles[role]?.map((value) => value.name);
  const ranges = (kind: ItemKind) => fx.items.filterValues(token, kind).ranges;

  beforeEach(() => {
    fx = createProfileFixture();
    const { profile } = fx.profiles.create({ name: 'Ana' });
    token = fx.sessions.open(profile.id).token;
  });

  afterEach(() => {
    fx.cleanup();
  });

  it('offers nothing for an empty library, even with catalogs full of values', () => {
    fx.collections.create(token, { name: 'Vacía' });
    expect(fx.items.filterValues(token, 'game')).toEqual({
      roles: {},
      ranges: {},
      collections: [],
      performers: [],
    });
  });

  it('offers the collections with items of that kind outside the trash, by name', () => {
    const game = item('game', 'Juego', {}).id;
    const trashed = item('game', 'En la papelera', {}).id;
    const movie = item('movie', 'Película', {}).id;
    const tenth = fx.collections.create(token, { name: 'Lista 10' }).id;
    const second = fx.collections.create(token, { name: 'Lista 2' }).id;
    const onlyTrash = fx.collections.create(token, { name: 'Solo papelera' }).id;
    const movies = fx.collections.create(token, { name: 'Cine' }).id;
    fx.collections.create(token, { name: 'Vacía' });
    fx.collections.changeMemberships(token, {
      add: [
        { collectionId: tenth, itemId: game },
        { collectionId: second, itemId: game },
        { collectionId: onlyTrash, itemId: trashed },
        { collectionId: movies, itemId: movie },
      ],
      remove: [],
    });
    fx.items.moveToTrash(token, trashed);

    expect(fx.items.filterValues(token, 'game').collections).toEqual([
      { id: second, name: 'Lista 2', aliases: [] },
      { id: tenth, name: 'Lista 10', aliases: [] },
    ]);
    expect(fx.items.filterValues(token, 'movie').collections.map((c) => c.name)).toEqual(['Cine']);
    expect(fx.items.filterValues(token, 'series').collections).toEqual([]);
  });

  it('offers only the values used by items of that kind', () => {
    const romhack = entry('tag', 'Romhack');
    const oscar = entry('tag', 'Óscar');
    entry('tag', 'Sin usar');
    item('game', 'Juego', { tag: existing(romhack) });
    item('movie', 'Película', { tag: existing(oscar) });

    expect(names('game', 'tag')).toEqual(['Romhack']);
    expect(names('movie', 'tag')).toEqual(['Óscar']);
    expect(names('series', 'tag')).toBeUndefined();
  });

  it('does not count items in the trash, and counts them again when restored', () => {
    const romhack = entry('tag', 'Romhack');
    const { id } = item('game', 'Juego', { tag: existing(romhack) });

    fx.items.moveToTrash(token, id);
    expect(names('game', 'tag')).toBeUndefined();

    fx.items.restore(token, id);
    expect(names('game', 'tag')).toEqual(['Romhack']);
  });

  it('keeps roles with the same catalog apart', () => {
    const pc = entry('platform', 'PC de prueba');
    const switch2 = entry('platform', 'Consola de prueba');
    item('game', 'Juego', { owned_on: existing(pc), released_on: existing(pc, switch2) });

    expect(names('game', 'owned_on')).toEqual(['PC de prueba']);
    expect(names('game', 'released_on')).toEqual(['Consola de prueba', 'PC de prueba']);
  });

  it('lists a value used by several items once, sorted ignoring case and accents', () => {
    const zelda = entry('tag', 'zelda');
    const abaco = entry('tag', 'Ábaco');
    const metroid = entry('tag', 'Metroid');
    item('game', 'Uno', { tag: existing(zelda, abaco) });
    item('game', 'Dos', { tag: existing(zelda, metroid) });

    expect(names('game', 'tag')).toEqual(['Ábaco', 'Metroid', 'zelda']);
  });

  it('sorts the numbers in names by value', () => {
    const tags = ['Parte 10', 'Parte 2', 'Parte 1'].map((name) => entry('tag', name));
    item('game', 'Juego', { tag: existing(...tags) });

    expect(names('game', 'tag')).toEqual(['Parte 1', 'Parte 2', 'Parte 10']);
  });

  it('includes the other names of each value', () => {
    const drive = entry('platform', 'Mega Drive de prueba', ['Genesis de prueba']);
    item('game', 'Juego', { owned_on: existing(drive) });

    expect(fx.items.filterValues(token, 'game').roles.owned_on).toEqual([
      { id: drive, name: 'Mega Drive de prueba', aliases: ['Genesis de prueba'] },
    ]);
  });

  it('follows renames and deletions in the catalog', () => {
    const tag = entry('tag', 'Romhack');
    item('game', 'Juego', { tag: existing(tag) });

    fx.catalogs.update(token, tag, { name: 'Hack', aliases: [], scope: null });
    expect(names('game', 'tag')).toEqual(['Hack']);

    fx.catalogs.delete(token, tag);
    expect(names('game', 'tag')).toBeUndefined();
  });

  // Filling the library takes seconds on a loaded machine, beyond Vitest's default 5 s; only
  // filterValues itself is timed, below.
  it('answers quickly with 10,000 items and many values', { timeout: 20_000 }, () => {
    const tags = Array.from({ length: 2_000 }, (_, index) => entry('tag', `Etiqueta ${index}`));
    const { db } = fx.sessions.require(token);
    const insertItem = db.prepare(
      `INSERT INTO item (uuid, kind, title, title_norm, created_at, updated_at)
       VALUES (?, 'game', ?, ?, '2026-01-01', '2026-01-01')`,
    );
    const insertEntry = db.prepare(
      "INSERT INTO item_entry (item_id, entry_id, role) VALUES (?, ?, 'tag')",
    );
    db.transaction(() => {
      for (let index = 0; index < 10_000; index += 1) {
        const id = Number(insertItem.run(`u-${index}`, `J ${index}`, `j ${index}`).lastInsertRowid);
        for (let tag = 0; tag < 5; tag += 1) {
          insertEntry.run(id, tags[(index + tag * 37) % tags.length]);
        }
      }
    })();

    const start = performance.now();
    const values = fx.items.filterValues(token, 'game');
    expect(performance.now() - start).toBeLessThan(1_000);
    expect(values.roles.tag).toHaveLength(2_000);
  });

  describe('ranges', () => {
    const game = (title: string, draft: Partial<typeof EMPTY_ITEM_DRAFT>) =>
      fx.items.create(token, 'game', { ...EMPTY_ITEM_DRAFT, title, ...draft });

    it('offers the earliest release year of each item, from the lowest to the highest', () => {
      game('Antiguo', {
        releases: [
          { region: null, date: { year: 2004 } },
          { region: null, date: { year: 1998, month: 3 } },
        ],
      });
      game('Nuevo', { releases: [{ region: null, date: { year: 2021, month: 5, day: 2 } }] });
      // Its later release does not make the range wider: the year is its earliest one.
      game('Reeditado', {
        releases: [
          { region: null, date: { year: 2000 } },
          { region: null, date: { year: 2030 } },
        ],
      });
      game('Sin fecha', {});

      expect(ranges('game')).toEqual({ releaseYear: { min: 1998, max: 2021 } });
    });

    it('offers whole hours that take in every item: 10:30 is at most 11', () => {
      game('Corto', { minutesPlayed: 90 });
      game('Largo', { minutesPlayed: 10 * 60 + 30 });

      expect(ranges('game').hoursPlayed).toEqual({ min: 1, max: 11 });
    });

    it('offers the years of the end dates, without the unknown ones', () => {
      game('Fin 2019', { finishedOn: knownUsageDate({ year: 2019, month: 5 }) });
      game('Fin 2024', { finishedOn: knownUsageDate({ year: 2024, month: 1, day: 2 }) });
      game('Indeterminado', { finishedOn: UNKNOWN_USAGE_DATE });

      expect(ranges('game').finishedYear).toEqual({ min: 2019, max: 2024 });
    });

    it('offers seasons to series only', () => {
      fx.items.create(token, 'series', { ...EMPTY_ITEM_DRAFT, title: 'Una', seasonsCount: 1 });
      fx.items.create(token, 'series', { ...EMPTY_ITEM_DRAFT, title: 'Siete', seasonsCount: 7 });
      fx.items.create(token, 'series', { ...EMPTY_ITEM_DRAFT, title: 'Sin dato' });

      expect(ranges('series')).toEqual({ seasons: { min: 1, max: 7 } });
      expect(ranges('movie')).toEqual({});
    });

    it('leaves out the trash and the other kinds', () => {
      const { id } = game('Basura', { minutesPlayed: 6000 });
      game('Juego', { minutesPlayed: 120 });
      fx.items.create(token, 'movie', {
        ...EMPTY_ITEM_DRAFT,
        title: 'Película',
        releases: [{ region: null, date: { year: 1950 } }],
      });
      fx.items.moveToTrash(token, id);

      expect(ranges('game')).toEqual({ hoursPlayed: { min: 2, max: 2 } });
      expect(ranges('movie')).toEqual({ releaseYear: { min: 1950, max: 1950 } });
    });
  });
});
