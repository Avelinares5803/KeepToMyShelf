-- Anime as a fourth kind. SQLite cannot change a CHECK constraint, so three tables are
-- rebuilt with their rows and ids intact: create a copy, move the rows, drop the original
-- and rename the copy. Foreign keys are off while migrations run and are checked before
-- commit; the tables that point to a rebuilt one refer to it by name, so they keep working.
-- Dropping a table also drops its indexes and triggers: they are created again below.

-- item: the 'anime' kind, its release format and the range of seasons an entry covers.
CREATE TABLE item_new (
  id             INTEGER PRIMARY KEY,
  uuid           TEXT NOT NULL UNIQUE,
  kind           TEXT NOT NULL CHECK (kind IN ('game', 'movie', 'series', 'anime')),
  -- Either a real title or a placeholder number ("Untitled 3"), never both nor neither.
  title          TEXT CHECK (title IS NULL OR length(trim(title)) > 0),
  title_norm     TEXT,
  placeholder_no INTEGER CHECK (placeholder_no > 0),
  description    TEXT,
  notes          TEXT,
  is_favorite    INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
  -- Half stars: 1 = 0.5 stars ... 10 = 5 stars. NULL = not rated.
  rating         INTEGER CHECK (rating BETWEEN 1 AND 10),
  status         TEXT CHECK (status IN ('not_started', 'in_progress', 'completed', 'abandoned')),
  is_replay      INTEGER NOT NULL DEFAULT 0 CHECK (is_replay IN (0, 1)),
  owns_physical  INTEGER NOT NULL DEFAULT 0 CHECK (owns_physical IN (0, 1)),
  owns_digital   INTEGER NOT NULL DEFAULT 0 CHECK (owns_digital IN (0, 1)),
  -- Partial date ("2021", "2021-03", "2021-03-14") or 'unknown'. Semantic rules live in core/dates.
  started_on     TEXT CHECK (
    started_on IS NULL
    OR started_on = 'unknown'
    OR started_on GLOB '[0-9][0-9][0-9][0-9]'
    OR started_on GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]'
    OR started_on GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'
  ),
  finished_on    TEXT CHECK (
    finished_on IS NULL
    OR finished_on = 'unknown'
    OR finished_on GLOB '[0-9][0-9][0-9][0-9]'
    OR finished_on GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]'
    OR finished_on GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]'
  ),
  minutes_played INTEGER CHECK (minutes_played >= 0),
  -- Anime only: TV series, movie, OVA, ONA or special. NULL = not set.
  release_format TEXT CHECK (release_format IN ('tv', 'movie', 'ova', 'ona', 'special')),
  -- Anime only: the seasons this entry covers, not how many the anime has. One season is
  -- stored as season_from alone ("from 2 to 2" is "2"), so season_to is always greater.
  season_from    INTEGER CHECK (season_from >= 1),
  season_to      INTEGER,
  -- A cover in use cannot be deleted: unused files are removed by a sweep afterwards.
  cover_media_id INTEGER REFERENCES media_file (id) ON DELETE RESTRICT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL,
  -- Trash: NULL = not in the trash.
  deleted_at     TEXT,
  CHECK ((title IS NULL) = (placeholder_no IS NOT NULL)),
  CHECK ((title IS NULL) = (title_norm IS NULL)),
  CHECK (kind = 'game' OR minutes_played IS NULL),
  CHECK (kind = 'anime' OR release_format IS NULL),
  CHECK (kind = 'anime' OR (season_from IS NULL AND season_to IS NULL)),
  CHECK (season_to IS NULL OR (season_from IS NOT NULL AND season_to > season_from))
) STRICT;

INSERT INTO item_new (
  id, uuid, kind, title, title_norm, placeholder_no, description, notes, is_favorite, rating,
  status, is_replay, owns_physical, owns_digital, started_on, finished_on, minutes_played,
  cover_media_id, created_at, updated_at, deleted_at
)
  SELECT
    id, uuid, kind, title, title_norm, placeholder_no, description, notes, is_favorite, rating,
    status, is_replay, owns_physical, owns_digital, started_on, finished_on, minutes_played,
    cover_media_id, created_at, updated_at, deleted_at
  FROM item;
DROP TABLE item;
ALTER TABLE item_new RENAME TO item;

-- Placeholder numbers are unique per kind, including items in the trash.
CREATE UNIQUE INDEX item_placeholder_unique ON item (kind, placeholder_no)
  WHERE placeholder_no IS NOT NULL;
CREATE INDEX item_library ON item (kind, deleted_at, title_norm);
CREATE INDEX item_cover ON item (cover_media_id);

-- A CHECK cannot look at another table: these triggers keep the cover an image among the
-- files items use (never a document nor a kept original).
CREATE TRIGGER item_cover_insert BEFORE INSERT ON item
WHEN NEW.cover_media_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM media_file WHERE id = NEW.cover_media_id AND kind = 'image' AND store = 'files'
)
BEGIN
  SELECT RAISE(ABORT, 'item cover must be a stored image');
END;

CREATE TRIGGER item_cover_update BEFORE UPDATE OF cover_media_id ON item
WHEN NEW.cover_media_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM media_file WHERE id = NEW.cover_media_id AND kind = 'image' AND store = 'files'
)
BEGIN
  SELECT RAISE(ABORT, 'item cover must be a stored image');
END;

-- catalog_entry: anime genres, demographics and original works.
CREATE TABLE catalog_entry_new (
  id       INTEGER PRIMARY KEY,
  catalog  TEXT NOT NULL CHECK (catalog IN (
    'platform', 'game_genre', 'screen_genre', 'tag', 'region', 'company', 'person', 'franchise',
    'country', 'anime_genre', 'anime_demographic', 'source_work'
  )),
  -- Case and accents matter: "Hipo", "Hipó" and "HIPO" are different values.
  name     TEXT NOT NULL CHECK (length(trim(name)) > 0),
  -- Name without case or accents, only used for searching.
  name_key TEXT NOT NULL,
  -- Movie/series genres only: limit a genre to movies or to series. NULL = both.
  scope    TEXT CHECK (scope IN ('movie', 'series')),
  CHECK (scope IS NULL OR catalog = 'screen_genre'),
  UNIQUE (catalog, name)
) STRICT;

INSERT INTO catalog_entry_new (id, catalog, name, name_key, scope)
  SELECT id, catalog, name, name_key, scope FROM catalog_entry;
DROP TABLE catalog_entry;
ALTER TABLE catalog_entry_new RENAME TO catalog_entry;
CREATE INDEX catalog_entry_search ON catalog_entry (catalog, name_key);

-- item_entry: the roles of the anime. Its genres use the 'genre' role, like every kind.
CREATE TABLE item_entry_new (
  item_id    INTEGER NOT NULL REFERENCES item (id) ON DELETE CASCADE,
  entry_id   INTEGER NOT NULL REFERENCES catalog_entry (id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN (
    'released_on', 'owned_on', 'genre', 'franchise', 'developer', 'publisher', 'producer',
    'director', 'composer', 'actor', 'tag', 'origin_country',
    'studio', 'source_work', 'original_creator', 'demographic'
  )),
  -- Order chosen by the user (e.g. main cast first).
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (item_id, entry_id, role)
) STRICT;

INSERT INTO item_entry_new (item_id, entry_id, role, sort_order)
  SELECT item_id, entry_id, role, sort_order FROM item_entry;
DROP TABLE item_entry;
ALTER TABLE item_entry_new RENAME TO item_entry;
CREATE INDEX item_entry_entry ON item_entry (entry_id);

-- Openings and endings of an anime, each list in the order chosen by the user.
CREATE TABLE item_song (
  id         INTEGER PRIMARY KEY,
  item_id    INTEGER NOT NULL REFERENCES item (id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('opening', 'ending')),
  title      TEXT NOT NULL CHECK (length(trim(title)) > 0),
  sort_order INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE INDEX item_song_item ON item_song (item_id);

-- Who performs each song: people from the 'person' catalog (the app checks the catalog).
-- Deleting a person removes them from the song; the song is kept.
CREATE TABLE item_song_performer (
  song_id    INTEGER NOT NULL REFERENCES item_song (id) ON DELETE CASCADE,
  entry_id   INTEGER NOT NULL REFERENCES catalog_entry (id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (song_id, entry_id)
) STRICT;

CREATE INDEX item_song_performer_entry ON item_song_performer (entry_id);
