import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { normalizeForSearch } from '../../src/core/text/normalize';

export interface SeedItem {
  readonly title?: string;
  readonly placeholder?: number;
  readonly kind?: string;
  readonly rating?: number;
  readonly startedOn?: string;
  readonly finishedOn?: string;
  readonly createdAt?: string;
  readonly alternateTitle?: string;
  readonly releaseDate?: string;
  /** Games only. */
  readonly minutesPlayed?: number;
  /** Series only. */
  readonly seasons?: number;
  /** Anime only: 'tv', 'movie', 'ova', 'ona' or 'special'. */
  readonly releaseFormat?: string;
  /** Anime only: the seasons it covers; `seasonTo` greater than `seasonFrom`, or none. */
  readonly seasonFrom?: number;
  readonly seasonTo?: number;
  readonly status?: string;
  readonly favorite?: boolean;
  readonly replay?: boolean;
  readonly physical?: boolean;
  readonly digital?: boolean;
  /** Catalog values, created if they do not exist yet. */
  readonly entries?: readonly SeedEntry[];
  /** Anime only: openings and endings, with performers created as people if needed. */
  readonly songs?: readonly SeedSong[];
}

export interface SeedSong {
  readonly type: 'opening' | 'ending';
  readonly title: string;
  readonly performers?: readonly string[];
}

export interface SeedEntry {
  readonly role: string;
  readonly catalog: string;
  readonly name: string;
  readonly aliases?: readonly string[];
}

export interface SeedCollection {
  readonly name: string;
  /** Titles of items already seeded, or their titles and when they were added. */
  readonly items?: readonly (string | { readonly title: string; readonly addedAt: string })[];
}

/** The open profile's library database. */
function openLibrary(dataDir: string): Database.Database {
  const profilesDir = join(dataDir, 'profiles');
  const [profileId] = readdirSync(profilesDir);
  return new Database(join(profilesDir, profileId!, 'library.db'));
}

/**
 * Writes collections straight into the open profile's database, with the items of the given
 * titles, until adding items has its own screen.
 */
export function seedCollections(dataDir: string, collections: readonly SeedCollection[]): void {
  const db = openLibrary(dataDir);
  const now = '2026-01-01T00:00:00.000Z';
  db.transaction(() => {
    collections.forEach((collection, index) => {
      const id = db
        .prepare(
          `INSERT INTO collection (uuid, name, name_key, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .run(
          `seed-${index}-${Math.random()}`,
          collection.name,
          normalizeForSearch(collection.name),
          now,
          now,
        ).lastInsertRowid;
      for (const member of collection.items ?? []) {
        const { title, addedAt } =
          typeof member === 'string' ? { title: member, addedAt: now } : member;
        const item = db.prepare('SELECT id FROM item WHERE title = ?').get(title) as
          { id: number } | undefined;
        if (item === undefined) throw new Error(`No seeded item is called ${title}`);
        db.prepare(
          'INSERT INTO collection_item (collection_id, item_id, added_at) VALUES (?, ?, ?)',
        ).run(id, item.id, addedAt);
      }
    });
  })();
  db.close();
}

/**
 * Writes items straight into the open profile's database, which is much faster than filling
 * in the form for each one. The screen reads them the next time it asks for the list.
 */
export function seedItems(dataDir: string, items: readonly SeedItem[]): void {
  const db = openLibrary(dataDir);
  const insert = db.prepare(
    `INSERT INTO item (uuid, kind, title, title_norm, placeholder_no, rating, started_on,
       finished_on, minutes_played, release_format, season_from, season_to, status, is_favorite,
       is_replay, owns_physical, owns_digital, created_at, updated_at)
     VALUES (@uuid, @kind, @title, @titleNorm, @placeholder, @rating, @startedOn, @finishedOn,
       @minutesPlayed, @releaseFormat, @seasonFrom, @seasonTo, @status, @favorite, @replay,
       @physical, @digital, @createdAt, @createdAt)`,
  );
  const entryId = (entry: SeedEntry): number => {
    const found = db
      .prepare('SELECT id FROM catalog_entry WHERE catalog = ? AND name = ?')
      .get(entry.catalog, entry.name) as { id: number } | undefined;
    if (found) return found.id;
    const id = Number(
      db
        .prepare('INSERT INTO catalog_entry (catalog, name, name_key) VALUES (?, ?, ?)')
        .run(entry.catalog, entry.name, normalizeForSearch(entry.name)).lastInsertRowid,
    );
    for (const alias of entry.aliases ?? []) {
      db.prepare('INSERT INTO catalog_entry_alias (entry_id, name, name_key) VALUES (?, ?, ?)').run(
        id,
        alias,
        normalizeForSearch(alias),
      );
    }
    return id;
  };
  db.transaction(() => {
    items.forEach((item, index) => {
      const id = insert.run({
        uuid: `seed-${index}-${Math.random()}`,
        kind: item.kind ?? 'game',
        title: item.title ?? null,
        titleNorm: item.title === undefined ? null : normalizeForSearch(item.title),
        placeholder: item.placeholder ?? null,
        rating: item.rating ?? null,
        startedOn: item.startedOn ?? null,
        finishedOn: item.finishedOn ?? null,
        minutesPlayed: item.minutesPlayed ?? null,
        releaseFormat: item.releaseFormat ?? null,
        seasonFrom: item.seasonFrom ?? null,
        seasonTo: item.seasonTo ?? null,
        status: item.status ?? null,
        favorite: item.favorite ? 1 : 0,
        replay: item.replay ? 1 : 0,
        physical: item.physical ? 1 : 0,
        digital: item.digital ? 1 : 0,
        createdAt: item.createdAt ?? '2026-01-01T00:00:00.000Z',
      }).lastInsertRowid;
      for (const entry of item.entries ?? []) {
        db.prepare('INSERT INTO item_entry (item_id, entry_id, role) VALUES (?, ?, ?)').run(
          id,
          entryId(entry),
          entry.role,
        );
      }
      if (item.alternateTitle !== undefined) {
        db.prepare('INSERT INTO item_alt_title (item_id, title, title_norm) VALUES (?, ?, ?)').run(
          id,
          item.alternateTitle,
          normalizeForSearch(item.alternateTitle),
        );
      }
      if (item.releaseDate !== undefined) {
        db.prepare('INSERT INTO item_release (item_id, date) VALUES (?, ?)').run(
          id,
          item.releaseDate,
        );
      }
      (item.songs ?? []).forEach((song, order) => {
        const songId = db
          .prepare('INSERT INTO item_song (item_id, type, title, sort_order) VALUES (?, ?, ?, ?)')
          .run(id, song.type, song.title, order).lastInsertRowid;
        (song.performers ?? []).forEach((name, position) => {
          db.prepare(
            'INSERT INTO item_song_performer (song_id, entry_id, sort_order) VALUES (?, ?, ?)',
          ).run(songId, entryId({ role: '', catalog: 'person', name }), position);
        });
      });
      if (item.seasons !== undefined) {
        db.prepare('INSERT INTO series_details (item_id, seasons_count) VALUES (?, ?)').run(
          id,
          item.seasons,
        );
      }
    });
  })();
  db.close();
}
