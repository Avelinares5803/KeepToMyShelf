import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { app, BrowserWindow, dialog, Menu, protocol, session, shell } from 'electron';
import { DEFAULT_MEDIA_LIMITS } from '../core/media/import-rules';
import {
  BACKGROUND_SETTING_DEFAULTS,
  BACKUP_SETTING_DEFAULTS,
  LIBRARY_SETTING_DEFAULTS,
  MEDIA_SETTING_DEFAULTS,
  type AppSettings,
} from '../shared/settings';
import { BackgroundService } from './application/background-service';
import { BackupLock } from './application/backup-lock';
import { BackupService } from './application/backup-service';
import { CatalogService } from './application/catalog-service';
import { CollectionService } from './application/collection-service';
import { ExportService } from './application/export-service';
import { ImportService } from './application/import-service';
import { ItemService } from './application/item-service';
import { MediaService } from './application/media-service';
import { ProfileService } from './application/profile-service';
import { RestoreService } from './application/restore-service';
import { ScheduledBackupService } from './application/scheduled-backup-service';
import { SessionManager } from './application/session-manager';
import { SettingsService } from './application/settings-service';
import { StatsService } from './application/stats-service';
import { openAppDatabase } from './infrastructure/db/app-database';
import { createDataPaths } from './infrastructure/paths';
import { ensureWritableDir, resolveUserDataLocation } from './infrastructure/user-data-location';
import { registerIpcHandlers, sendScheduledBackupFailure } from './ipc/register-handlers';
import { createMediaProtocolHandler, MEDIA_SCHEME } from './media-protocol';
import { denyAllPermissions } from './security';
import { createMainWindow } from './window';

/** How long after opening a profile its scheduled backup starts, if one is due. */
const SCHEDULED_BACKUP_DELAY_MS = 1000;

function startApp(): void {
  const paths = createDataPaths(app.getPath('userData'));
  mkdirSync(paths.profilesDir, { recursive: true });
  const appDb = openAppDatabase(paths.appDatabase);

  const defaults: AppSettings = {
    language: app.getLocale().startsWith('es') ? 'es' : 'en',
    theme: 'system',
    ...MEDIA_SETTING_DEFAULTS,
    ...BACKGROUND_SETTING_DEFAULTS,
    ...LIBRARY_SETTING_DEFAULTS,
    ...BACKUP_SETTING_DEFAULTS,
  };
  const now = () => new Date();
  const settings = new SettingsService(appDb, defaults);
  const sessions = new SessionManager({
    appDb,
    paths,
    now,
    newId: randomUUID,
    languageOf: (profileId) => settings.getForProfile(profileId).language,
    onOpen: (session) => {
      media.onSessionOpened(session);
      // Once the profile is on screen: making the snapshot holds the main process for a moment.
      setTimeout(() => void scheduledBackups.runDue(), SCHEDULED_BACKUP_DELAY_MS);
    },
    onClose: (session) => media.onSessionClosing(session),
  });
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
    // Copies of the documents opened in the system viewer go to the system's temporary
    // folder; tests keep them inside their own data folder.
    openedDocumentsDir: userDataOverride
      ? join(userDataOverride, 'opened-documents')
      : join(app.getPath('temp'), 'KeepToMyShelf', 'opened-documents'),
    // shell.openPath asks Windows to open the file with its default program, like a double
    // click in the File Explorer.
    openWithSystem: (path) => shell.openPath(path),
    showItemInFolder: (path) => shell.showItemInFolder(path),
  });
  // Copies left from the last run that a viewer kept open.
  media.clearOpenedDocuments();
  // Backups and restores share it: only one of them runs at a time.
  const backupLock = new BackupLock();
  const backups = new BackupService({
    appDb,
    paths,
    sessions,
    settings,
    lock: backupLock,
    media,
    appVersion: app.getVersion(),
    now,
    // Like a double click on the folder in the File Explorer.
    openFolder: (path) => shell.openPath(path),
  });
  // Files left by a backup the last run could not finish.
  backups.removeLeftovers();
  const profiles = new ProfileService({
    appDb,
    paths,
    sessions,
    settings,
    backups,
    now,
    newId: randomUUID,
  });
  const scheduledBackups = new ScheduledBackupService({
    sessions,
    settings,
    profiles,
    backups,
    lock: backupLock,
    now,
    onFailure: sendScheduledBackupFailure,
  });
  const restores = new RestoreService({
    appDb,
    paths,
    sessions,
    settings,
    profiles,
    backups,
    lock: backupLock,
    now,
    newId: randomUUID,
  });
  // Backups a restore interrupted by the last run left half extracted.
  restores.removeLeftovers();
  const items = new ItemService({ sessions, now, newId: randomUUID, media });
  const catalogs = new CatalogService({ appDb, paths, sessions });
  const collections = new CollectionService({ sessions, now, newId: randomUUID, media });
  const exports = new ExportService({
    sessions,
    profiles,
    settings,
    appVersion: app.getVersion(),
    now,
  });
  const imports = new ImportService({ sessions, backups, lock: backupLock, newId: randomUUID });
  const backgrounds = new BackgroundService({
    appDb,
    dir: paths.backgroundsDir,
    sessions,
    settings,
    now,
    showItemInFolder: (path) => shell.showItemInFolder(path),
  });
  // Imports left half-way by the last run, and files no background uses.
  backgrounds.onStartup();

  profiles.removeDeletedProfileFolders();
  registerIpcHandlers({
    profiles,
    sessions,
    settings,
    items,
    catalogs,
    media,
    collections,
    backgrounds,
    backups,
    restores,
    exports,
    imports,
    stats: new StatsService({ sessions }),
  });
  // Every ktms-media:// request the UI makes (e.g. an <img src>) is answered here.
  protocol.handle(MEDIA_SCHEME, createMediaProtocolHandler(media, backgrounds));

  // Camera, microphone, location, notifications...: the app uses none of them.
  denyAllPermissions(session.defaultSession);

  // The app has its own top bar; the default Electron menu (File, Edit, View...) is removed.
  // Editing shortcuts (copy, paste, undo...) keep working in text fields on Windows and Linux.
  Menu.setApplicationMenu(null);

  // Close databases cleanly so the WAL is checkpointed into the main file.
  app.on('will-quit', () => {
    sessions.closeCurrent();
    appDb.close();
  });

  createMainWindow({ stateFile: paths.windowStateFile });
}

// The data folder must be chosen before the app is ready: Electron and the single-instance lock
// below start using it right away.
// process.execPath is KeepToMyShelf.exe once packaged (electron.exe in development).
const userDataLocation = resolveUserDataLocation({
  env: process.env,
  exeDir: dirname(process.execPath),
});
// Automated tests point the app at a temporary data folder so real user data is never touched.
const userDataOverride = userDataLocation.kind === 'override' ? userDataLocation.dir : undefined;
let portableDataError: unknown = null;
if (userDataLocation.kind === 'portable') {
  try {
    ensureWritableDir(userDataLocation.dir);
  } catch (error) {
    portableDataError = error;
  }
}
if (userDataLocation.kind !== 'default') {
  app.setPath('userData', userDataLocation.dir);
}

// Custom schemes must be declared before the app is ready. "standard" makes URLs parse like
// https:// ones; "secure" lets a page use them without mixed-content warnings.
protocol.registerSchemesAsPrivileged([
  { scheme: MEDIA_SCHEME, privileges: { standard: true, secure: true } },
]);

if (userDataLocation.kind === 'portable' && portableDataError !== null) {
  // Without this message the app would just not open (see ensureWritableDir).
  console.error('Portable data folder is not writable', portableDataError);
  dialog.showErrorBox(
    'KeepToMyShelf',
    `No se puede escribir en la carpeta de datos / The data folder is not writable:\n${userDataLocation.dir}\n\n` +
      'Mueve KeepToMyShelf a una carpeta en la que puedas escribir, como Documentos o una memoria USB.\n' +
      'Move KeepToMyShelf to a folder you can write to, such as Documents or a USB drive.\n\n' +
      String(portableDataError),
  );
  app.exit(1);
} else if (!app.requestSingleInstanceLock()) {
  // Only one instance may run at a time: two processes writing the same database could corrupt it.
  app.quit();
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (window) {
      if (window.isMinimized()) window.restore();
      window.focus();
    }
  });

  app.on('window-all-closed', () => app.quit());

  void app.whenReady().then(() => {
    try {
      startApp();
    } catch (error) {
      // Without its databases the app cannot work: tell the user instead of showing a blank window.
      console.error('Startup failed', error);
      dialog.showErrorBox(
        'KeepToMyShelf',
        `No se pudo iniciar la aplicación / The app could not start.\n\n${String(error)}`,
      );
      app.exit(1);
    }
  });
}
