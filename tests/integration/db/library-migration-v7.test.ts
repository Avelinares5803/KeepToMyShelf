import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase, type SqliteDatabase } from '../../../src/main/infrastructure/db/connection';
import { openLibraryDatabase } from '../../../src/main/infrastructure/db/library-database';
import { libraryMigrations } from '../../../src/main/infrastructure/db/migrations/library';
import { getSchemaVersion, migrate } from '../../../src/main/infrastructure/db/migrator';
import { createTempDir } from '../../support/temp-dir';

const sha = (char: string) => char.repeat(64);
const NOW = '2026-12-01T10:00:00.000Z';

/** The columns item had in schema 6, in that order. */
const V6_ITEM_COLUMNS = [
  'id',
  'uuid',
  'kind',
  'title',
  'title_norm',
  'placeholder_no',
  'description',
  'notes',
  'is_favorite',
  'rating',
  'status',
  'is_replay',
  'owns_physical',
  'owns_digital',
  'started_on',
  'finished_on',
  'minutes_played',
  'created_at',
  'updated_at',
  'deleted_at',
  'cover_media_id',
].join(', ');

const V6_TABLES = [
  'series_details',
  'item_alt_title',
  'catalog_entry',
  'catalog_entry_alias',
  'item_entry',
  'item_release',
  'library_meta',
  'media_file',
  'item_media',
  'collection',
  'collection_item',
];

/** Every row of every table of schema 6, to compare before and after migrating. */
function snapshot(db: SqliteDatabase): Record<string, unknown[]> {
  const rows: Record<string, unknown[]> = {
    item: db.prepare(`SELECT ${V6_ITEM_COLUMNS} FROM item ORDER BY id`).all(),
  };
  for (const table of V6_TABLES) {
    rows[table] = db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all();
  }
  return rows;
}

/** Tables, indexes and triggers by name, leaving out the ones SQLite creates itself. */
function schemaObjects(db: SqliteDatabase): string[] {
  return db
    .prepare(
      `SELECT type || ' ' || name FROM sqlite_master
       WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name`,
    )
    .pluck()
    .all() as string[];
}

describe('library migration 6 → 7 (anime)', () => {
  let tempDir: ReturnType<typeof createTempDir>;
  let dbPath: string;
  let before: Record<string, unknown[]>;
  let objectsBefore: string[];

  beforeEach(() => {
    tempDir = createTempDir();
    dbPath = join(tempDir.path, 'library.db');

    // A library created by the previous version, with the three kinds and every table filled.
    const v6 = openDatabase(dbPath);
    migrate(v6, libraryMigrations.slice(0, 6));
    v6.exec(`
      INSERT INTO media_file (id, sha256, store, kind, format, byte_size, width, height, created_at)
      VALUES (10, '${sha('a')}', 'files', 'image', 'png', 100, 10, 20, '${NOW}'),
             (11, '${sha('b')}', 'files', 'document', 'pdf', 100, NULL, NULL, '${NOW}'),
             (12, '${sha('c')}', 'originals', 'image', 'png', 100, 10, 20, '${NOW}'),
             (13, '${sha('d')}', 'files', 'image', 'webp', 200, 30, 40, '${NOW}');
      UPDATE media_file SET original_id = 12 WHERE id = 13;

      INSERT INTO item (id, uuid, kind, title, title_norm, placeholder_no, description, notes,
        is_favorite, rating, status, is_replay, owns_physical, owns_digital, started_on,
        finished_on, minutes_played, created_at, updated_at, deleted_at, cover_media_id)
      VALUES
        (1, '${randomUUID()}', 'game', 'Chrono Trigger', 'chrono trigger', NULL, 'RPG', 'Notas',
         1, 10, 'completed', 1, 1, 1, '1995-03', 'unknown', 2730, '${NOW}', '${NOW}', NULL, 10),
        (2, '${randomUUID()}', 'movie', 'Alien', 'alien', NULL, NULL, NULL,
         0, 7, 'not_started', 0, 1, 0, NULL, NULL, NULL, '${NOW}', '${NOW}', NULL, 13),
        (3, '${randomUUID()}', 'series', NULL, NULL, 1, NULL, NULL,
         0, NULL, 'in_progress', 0, 0, 1, '2021', '2021-03-14', NULL, '${NOW}', '${NOW}', NULL, NULL),
        (5, '${randomUUID()}', 'series', 'Dark', 'dark', NULL, NULL, NULL,
         0, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, '${NOW}', '${NOW}', '${NOW}', NULL);

      INSERT INTO series_details (item_id, seasons_count, episodes_count)
      VALUES (3, 2, 20), (5, 3, 26);
      INSERT INTO item_alt_title (item_id, title, title_norm, sort_order)
      VALUES (1, 'クロノ・トリガー', 'クロノ・トリガー', 0), (5, 'Dark (Netflix)', 'dark (netflix)', 1);

      INSERT INTO catalog_entry (id, catalog, name, name_key, scope)
      VALUES (100, 'platform', 'Mega Drive', 'mega drive', NULL),
             (101, 'game_genre', 'RPG', 'rpg', NULL),
             (102, 'screen_genre', 'Terror', 'terror', 'movie'),
             (103, 'region', 'Japón', 'japon', NULL),
             (104, 'company', 'Square', 'square', NULL),
             (105, 'person', 'Ridley Scott', 'ridley scott', NULL),
             (106, 'country', 'Alemania', 'alemania', NULL),
             (107, 'franchise', 'Alien', 'alien', NULL),
             (108, 'tag', 'Clásico', 'clasico', NULL);
      INSERT INTO catalog_entry_alias (entry_id, name, name_key)
      VALUES (100, 'Genesis', 'genesis');
      INSERT INTO item_entry (item_id, entry_id, role, sort_order)
      VALUES (1, 100, 'owned_on', 0), (1, 101, 'genre', 0), (1, 104, 'developer', 0),
             (1, 108, 'tag', 0), (2, 102, 'genre', 0), (2, 105, 'director', 0),
             (2, 107, 'franchise', 0), (5, 106, 'origin_country', 0), (5, 108, 'tag', 1);
      INSERT INTO item_release (item_id, region_id, date, sort_order)
      VALUES (1, 103, '1995-03-11', 0), (1, NULL, '1995', 1), (2, NULL, '1979-05-25', 0);

      INSERT INTO item_media (item_id, media_id, label, sort_order)
      VALUES (1, 10, NULL, 0), (1, 11, 'Manual', 0), (2, 13, NULL, 0);

      INSERT INTO collection (id, uuid, name, name_key, cover_media_id, created_at, updated_at)
      VALUES (1, '${randomUUID()}', 'Favoritos', 'favoritos', 10, '${NOW}', '${NOW}');
      INSERT INTO collection_item (collection_id, item_id, added_at)
      VALUES (1, 1, '${NOW}'), (1, 2, '${NOW}'), (1, 5, '${NOW}');

      INSERT INTO library_meta (key, value) VALUES ('default_catalogs_loaded', 'es');
    `);
    before = snapshot(v6);
    objectsBefore = schemaObjects(v6);
    v6.close();
  });

  afterEach(() => {
    tempDir.remove();
  });

  const open = (run: (db: SqliteDatabase) => void) => {
    const db = openLibraryDatabase(dbPath);
    try {
      run(db);
    } finally {
      db.close();
    }
  };

  const insertItem = (db: SqliteDatabase, overrides: Record<string, unknown> = {}) => {
    const row: Record<string, unknown> = {
      uuid: randomUUID(),
      kind: 'anime',
      title: 'Frieren',
      title_norm: 'frieren',
      created_at: NOW,
      updated_at: NOW,
      ...overrides,
    };
    const columns = Object.keys(row);
    return Number(
      db
        .prepare(
          `INSERT INTO item (${columns.join(', ')}) VALUES (${columns.map((c) => `@${c}`).join(', ')})`,
        )
        .run(row).lastInsertRowid,
    );
  };

  it('keeps every row and id of every table, after a backup of schema 6', () => {
    open((db) => {
      expect(getSchemaVersion(db)).toBe(libraryMigrations.length);
      expect(snapshot(db)).toEqual(before);
      expect(db.pragma('foreign_key_check')).toEqual([]);
      expect(db.pragma('integrity_check', { simple: true })).toBe('ok');
    });

    const backups = readdirSync(join(tempDir.path, 'backups'));
    expect(backups).toEqual([expect.stringMatching(/^library-v6-.*\.db$/)]);
  });

  it('creates again the indexes and triggers of the rebuilt tables, and the song tables', () => {
    open((db) => {
      expect(schemaObjects(db).sort()).toEqual(
        [
          ...objectsBefore,
          'table item_song',
          'table item_song_performer',
          'index item_song_item',
          'index item_song_performer_entry',
        ].sort(),
      );
      expect(objectsBefore).toEqual(
        expect.arrayContaining([
          'index item_placeholder_unique',
          'index item_library',
          'index item_cover',
          'trigger item_cover_insert',
          'trigger item_cover_update',
        ]),
      );
      expect(
        db.prepare(`SELECT name FROM sqlite_master WHERE name LIKE '%_new%'`).pluck().all(),
      ).toEqual([]);
    });
  });

  it('keeps placeholder numbers unique per kind', () => {
    open((db) => {
      expect(() =>
        insertItem(db, { kind: 'series', title: null, title_norm: null, placeholder_no: 1 }),
      ).toThrow(/UNIQUE constraint failed/);
      expect(() =>
        insertItem(db, { title: null, title_norm: null, placeholder_no: 1 }),
      ).not.toThrow();
    });
  });

  it.each([
    ['a document', 11],
    ['a kept original', 12],
  ])('still refuses %s as the cover of an item', (_label, mediaId) => {
    open((db) => {
      expect(() => insertItem(db, { cover_media_id: mediaId })).toThrow(
        /item cover must be a stored image/,
      );
      expect(() =>
        db.prepare('UPDATE item SET cover_media_id = ? WHERE id = 1').run(mediaId),
      ).toThrow(/item cover must be a stored image/);
    });
  });

  it('keeps the tables that point to items linked to the rebuilt table', () => {
    open((db) => {
      expect(() =>
        db.prepare('INSERT INTO series_details (item_id, seasons_count) VALUES (999, 1)').run(),
      ).toThrow(/FOREIGN KEY constraint failed/);
      expect(() => db.prepare('DELETE FROM media_file WHERE id = 10').run()).toThrow(
        /FOREIGN KEY constraint failed/,
      );

      db.prepare('DELETE FROM item WHERE id IN (1, 5)').run();
      for (const table of [
        'series_details',
        'item_alt_title',
        'item_entry',
        'item_release',
        'item_media',
        'collection_item',
      ]) {
        expect(
          db.prepare(`SELECT COUNT(*) FROM ${table} WHERE item_id IN (1, 5)`).pluck().get(),
        ).toBe(0);
      }
      // Deleting a region keeps its dates, without a region; an alias goes with its value.
      db.prepare('DELETE FROM catalog_entry WHERE id IN (100, 103)').run();
      expect(db.prepare('SELECT COUNT(*) FROM catalog_entry_alias').pluck().get()).toBe(0);
      expect(db.prepare('SELECT item_id, region_id FROM item_release').all()).toEqual([
        { item_id: 2, region_id: null },
      ]);
    });
  });

  it('accepts a fully populated anime', () => {
    open((db) => {
      const id = insertItem(db, {
        status: 'completed',
        is_replay: 1,
        rating: 9,
        release_format: 'tv',
        season_from: 2,
        season_to: 3,
        cover_media_id: 10,
      });
      db.prepare('INSERT INTO series_details (item_id, episodes_count) VALUES (?, 28)').run(id);

      expect(
        db
          .prepare('SELECT kind, release_format, season_from, season_to FROM item WHERE id = ?')
          .get(id),
      ).toEqual({ kind: 'anime', release_format: 'tv', season_from: 2, season_to: 3 });
      expect(() => insertItem(db, { season_from: 1 })).not.toThrow();
      for (const format of ['movie', 'ova', 'ona', 'special']) {
        expect(() => insertItem(db, { release_format: format })).not.toThrow();
      }
    });
  });

  it.each([
    ['an unknown kind', { kind: 'book' }],
    ['an unknown release format', { release_format: 'web' }],
    ['a release format outside anime', { kind: 'series', release_format: 'tv' }],
    ['seasons outside anime', { kind: 'series', season_from: 1 }],
    ['season 0', { season_from: 0 }],
    ['a last season without a first one', { season_to: 2 }],
    ['the same first and last season', { season_from: 2, season_to: 2 }],
    ['a last season before the first one', { season_from: 3, season_to: 2 }],
    ['minutes played on an anime', { minutes_played: 60 }],
  ])('rejects %s', (_label, overrides) => {
    open((db) => {
      expect(() => insertItem(db, overrides)).toThrow(/CHECK constraint failed/);
    });
  });

  it('accepts the new catalogs and roles', () => {
    open((db) => {
      const id = insertItem(db);
      const addEntry = db.prepare(
        'INSERT INTO catalog_entry (catalog, name, name_key) VALUES (?, ?, ?)',
      );
      const link = db.prepare('INSERT INTO item_entry (item_id, entry_id, role) VALUES (?, ?, ?)');
      const pairs = [
        ['anime_genre', 'Mecha', 'genre'],
        ['anime_demographic', 'Shōnen', 'demographic'],
        ['source_work', 'Sōsō no Frieren', 'source_work'],
        ['person', 'Kanehito Yamada', 'original_creator'],
        ['company', 'Madhouse', 'studio'],
      ] as const;
      for (const [catalog, name, role] of pairs) {
        const entryId = addEntry.run(catalog, name, name.toLowerCase()).lastInsertRowid;
        expect(() => link.run(id, entryId, role)).not.toThrow();
      }
      expect(() => addEntry.run('anime_studio', 'X', 'x')).toThrow(/CHECK constraint failed/);
      expect(() => link.run(id, 101, 'animator')).toThrow(/CHECK constraint failed/);
      expect(() =>
        db
          .prepare(
            `INSERT INTO catalog_entry (catalog, name, name_key, scope)
             VALUES ('anime_genre', 'Isekai', 'isekai', 'series')`,
          )
          .run(),
      ).toThrow(/CHECK constraint failed/);
    });
  });

  describe('openings and endings', () => {
    const addSong = (db: SqliteDatabase, itemId: number, type: string, title: string) =>
      Number(
        db
          .prepare('INSERT INTO item_song (item_id, type, title) VALUES (?, ?, ?)')
          .run(itemId, type, title).lastInsertRowid,
      );
    const addPerformer = (db: SqliteDatabase, songId: number, entryId: number) =>
      db
        .prepare('INSERT INTO item_song_performer (song_id, entry_id) VALUES (?, ?)')
        .run(songId, entryId);

    it('keeps a song when one of its performers is deleted', () => {
      open((db) => {
        const id = insertItem(db);
        const songId = addSong(db, id, 'opening', 'Yūsha');
        addPerformer(db, songId, 105);
        expect(() => addPerformer(db, songId, 105)).toThrow(/UNIQUE constraint failed/);

        db.prepare('DELETE FROM catalog_entry WHERE id = 105').run();

        expect(db.prepare('SELECT id, title FROM item_song').all()).toEqual([
          { id: songId, title: 'Yūsha' },
        ]);
        expect(db.prepare('SELECT COUNT(*) FROM item_song_performer').pluck().get()).toBe(0);
      });
    });

    it('deletes the songs and their performers together with their item', () => {
      open((db) => {
        const id = insertItem(db);
        addPerformer(db, addSong(db, id, 'opening', 'Yūsha'), 105);
        addPerformer(db, addSong(db, id, 'ending', 'Anytime Anywhere'), 105);

        db.prepare('DELETE FROM item WHERE id = ?').run(id);

        expect(db.prepare('SELECT COUNT(*) FROM item_song').pluck().get()).toBe(0);
        expect(db.prepare('SELECT COUNT(*) FROM item_song_performer').pluck().get()).toBe(0);
      });
    });

    it.each([
      ['an unknown type', 'insert', 'Yūsha'],
      ['a blank title', 'opening', '  '],
    ])('rejects %s', (_label, type, title) => {
      open((db) => {
        const id = insertItem(db);
        expect(() => addSong(db, id, type, title)).toThrow(/CHECK constraint failed/);
      });
    });

    it('rejects a song of an item or a performer that does not exist', () => {
      open((db) => {
        expect(() => addSong(db, 999, 'opening', 'Yūsha')).toThrow(/FOREIGN KEY/);
        const songId = addSong(db, insertItem(db), 'opening', 'Yūsha');
        expect(() => addPerformer(db, songId, 999)).toThrow(/FOREIGN KEY/);
      });
    });
  });
});
