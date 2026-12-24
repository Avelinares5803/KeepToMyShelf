import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { BackgroundService } from '../../src/main/application/background-service';
import { BackupLock } from '../../src/main/application/backup-lock';
import { BackupService } from '../../src/main/application/backup-service';
import { RestoreService } from '../../src/main/application/restore-service';
import { CatalogService } from '../../src/main/application/catalog-service';
import { CollectionService } from '../../src/main/application/collection-service';
import { ExportService } from '../../src/main/application/export-service';
import { ImportService } from '../../src/main/application/import-service';
import { ItemService } from '../../src/main/application/item-service';
import { DEFAULT_MEDIA_LIMITS } from '../../src/core/media/import-rules';
import { MediaService } from '../../src/main/application/media-service';
import { ProfileService } from '../../src/main/application/profile-service';
import { ScheduledBackupService } from '../../src/main/application/scheduled-backup-service';
import { SessionManager } from '../../src/main/application/session-manager';
import { SettingsService } from '../../src/main/application/settings-service';
import { StatsService } from '../../src/main/application/stats-service';
import { openAppDatabase } from '../../src/main/infrastructure/db/app-database';
import type { SqliteDatabase } from '../../src/main/infrastructure/db/connection';
import { createDataPaths, type DataPaths } from '../../src/main/infrastructure/paths';
import {
  BACKGROUND_SETTING_DEFAULTS,
  BACKUP_SETTING_DEFAULTS,
  LIBRARY_SETTING_DEFAULTS,
  MEDIA_SETTING_DEFAULTS,
  type AppSettings,
} from '../../src/shared/settings';
import type { ScheduledBackupFailure } from '../../src/shared/backups';
import { createTempDir } from './temp-dir';

/** The app version written in the backups the fixture makes. */
export const FIXTURE_APP_VERSION = '0.0.0-test';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'es',
  theme: 'system',
  ...MEDIA_SETTING_DEFAULTS,
  ...BACKGROUND_SETTING_DEFAULTS,
  ...LIBRARY_SETTING_DEFAULTS,
  ...BACKUP_SETTING_DEFAULTS,
};

export interface ProfileFixture {
  readonly paths: DataPaths;
  readonly appDb: SqliteDatabase;
  readonly settings: SettingsService;
  readonly sessions: SessionManager;
  readonly profiles: ProfileService;
  readonly items: ItemService;
  readonly catalogs: CatalogService;
  readonly collections: CollectionService;
  readonly media: MediaService;
  readonly backgrounds: BackgroundService;
  readonly backups: BackupService;
  readonly restores: RestoreService;
  readonly exports: ExportService;
  readonly imports: ImportService;
  readonly stats: StatsService;
  /** Not started by opening a profile, as the app does: tests call `runDue`. */
  readonly scheduledBackups: ScheduledBackupService;
  readonly scheduledFailures: ScheduledBackupFailure[];
  /** Moves the clock forward (or back). */
  advanceDays(days: number): void;
  /** Folders "opened in the file explorer", in order. */
  readonly openedFolders: string[];
  /** Managed files shown in the file explorer, in order. */
  readonly revealedFiles: string[];
  /** Temporary folder for test files outside the app's data folder (e.g. files to import). */
  readonly scratchDir: string;
  /** Where the copies of opened documents go. */
  readonly openedDocumentsDir: string;
  /** Files "opened in the system viewer", in order. */
  readonly openedFiles: string[];
  /** What the system viewer answers next: '' when it opens the file, or an error message. */
  setViewerAnswer(answer: string): void;
  readonly cleanup: () => void;
}

/** Wires the profile services exactly like the app does, inside a temporary data folder. */
export function createProfileFixture(): ProfileFixture {
  const tempDir = createTempDir();
  const paths = createDataPaths(join(tempDir.path, 'data'));
  const scratchDir = join(tempDir.path, 'scratch');
  mkdirSync(paths.profilesDir, { recursive: true });
  mkdirSync(scratchDir);
  const appDb = openAppDatabase(paths.appDatabase);

  // Deterministic clock: each call advances one second.
  let tick = Date.parse('2026-10-22T10:00:00.000Z');
  const now = () => new Date((tick += 1000));

  const settings = new SettingsService(appDb, DEFAULT_SETTINGS);
  const sessions = new SessionManager({
    appDb,
    paths,
    now,
    newId: randomUUID,
    languageOf: (profileId) => settings.getForProfile(profileId).language,
    onOpen: (session) => media.onSessionOpened(session),
    onClose: (session) => media.onSessionClosing(session),
  });
  // Wired like the app: the optimized size and the PDF limit are the profile's preferences.
  // The system viewer is replaced by a recorder.
  const openedDocumentsDir = join(tempDir.path, 'opened-documents');
  const openedFiles: string[] = [];
  const revealedFiles: string[] = [];
  let viewerAnswer = '';
  const media = new MediaService({
    sessions,
    paths,
    now,
    limitsFor: (profileId) => {
      const preferences = settings.getForProfile(profileId);
      return {
        ...DEFAULT_MEDIA_LIMITS,
        optimizedMaxSide: preferences.optimizedMaxSide,
        maxDocumentBytes: preferences.maxDocumentMegabytes * 1024 * 1024,
      };
    },
    openedDocumentsDir,
    openWithSystem: (path) => {
      openedFiles.push(path);
      return Promise.resolve(viewerAnswer);
    },
    showItemInFolder: (path) => revealedFiles.push(path),
  });
  // The file explorer is replaced by a recorder too.
  const openedFolders: string[] = [];
  const lock = new BackupLock();
  const backups = new BackupService({
    appDb,
    paths,
    sessions,
    settings,
    lock,
    media,
    appVersion: FIXTURE_APP_VERSION,
    now,
    openFolder: (path) => {
      openedFolders.push(path);
      return Promise.resolve('');
    },
  });
  const profiles = new ProfileService({
    appDb,
    paths,
    sessions,
    settings,
    backups,
    now,
    newId: randomUUID,
  });
  const scheduledFailures: ScheduledBackupFailure[] = [];
  const scheduledBackups = new ScheduledBackupService({
    sessions,
    settings,
    profiles,
    backups,
    lock,
    now,
    onFailure: (failure) => scheduledFailures.push(failure),
  });
  const restores = new RestoreService({
    appDb,
    paths,
    sessions,
    settings,
    profiles,
    backups,
    lock,
    now,
    newId: randomUUID,
  });
  const items = new ItemService({ sessions, now, newId: randomUUID, media });
  const catalogs = new CatalogService({ appDb, paths, sessions });
  const collections = new CollectionService({ sessions, now, newId: randomUUID, media });
  const exports = new ExportService({
    sessions,
    profiles,
    settings,
    appVersion: FIXTURE_APP_VERSION,
    now,
  });
  const imports = new ImportService({ sessions, backups, lock, newId: randomUUID });
  const backgrounds = new BackgroundService({
    appDb,
    dir: paths.backgroundsDir,
    sessions,
    settings,
    now,
    showItemInFolder: (path) => revealedFiles.push(path),
  });

  return {
    imports,
    stats: new StatsService({ sessions }),
    backgrounds,
    backups,
    restores,
    exports,
    scheduledBackups,
    scheduledFailures,
    advanceDays: (days) => {
      tick += days * 24 * 60 * 60 * 1000;
    },
    openedFolders,
    revealedFiles,
    catalogs,
    collections,
    media,
    scratchDir,
    openedDocumentsDir,
    openedFiles,
    setViewerAnswer: (answer) => {
      viewerAnswer = answer;
    },
    paths,
    appDb,
    settings,
    sessions,
    profiles,
    items,
    cleanup: () => {
      sessions.closeCurrent();
      appDb.close();
      tempDir.remove();
    },
  };
}
