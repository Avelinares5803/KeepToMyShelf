import { join } from 'node:path';
import { app, BrowserWindow, ipcMain, nativeTheme } from 'electron';
import type { BackupProgress, ScheduledBackupFailure } from '../../shared/backups';
import { IpcChannels, IpcEvents } from '../../shared/ipc';
import { ipcInputSchemas } from '../../shared/ipc-schemas';
import type { BackgroundService } from '../application/background-service';
import type { BackupService } from '../application/backup-service';
import type { CatalogService } from '../application/catalog-service';
import type { CollectionService } from '../application/collection-service';
import type { ExportService } from '../application/export-service';
import type { ImportService } from '../application/import-service';
import type { ItemService } from '../application/item-service';
import type { MediaService } from '../application/media-service';
import type { ProfileService } from '../application/profile-service';
import type { SessionManager } from '../application/session-manager';
import type { SettingsService } from '../application/settings-service';
import type { RestoreService } from '../application/restore-service';
import type { StatsService } from '../application/stats-service';
import {
  chooseBackupDestination,
  chooseBackupToRestore,
  chooseDocumentFiles,
  chooseExportDestination,
  chooseCsvToImport,
  chooseImageFiles,
  chooseLibraryToImport,
} from '../file-dialogs';
import { isTrustedSender } from '../security';
import { appPageUrl } from '../window';
import { createAsyncHandler, createHandler, forbiddenSender } from './create-handler';

export interface Services {
  readonly profiles: ProfileService;
  readonly sessions: SessionManager;
  readonly settings: SettingsService;
  readonly items: ItemService;
  readonly catalogs: CatalogService;
  readonly media: MediaService;
  readonly collections: CollectionService;
  readonly backgrounds: BackgroundService;
  readonly backups: BackupService;
  readonly restores: RestoreService;
  readonly exports: ExportService;
  readonly imports: ImportService;
  readonly stats: StatsService;
}

/** Tells the UI that a scheduled backup failed; a message sent without being asked. */
export function sendScheduledBackupFailure(failure: ScheduledBackupFailure): void {
  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send(IpcEvents.scheduledBackupFailed, failure);
  }
}

/** IPC handlers stay thin: validate input (createHandler) and delegate to a service. */
export function registerIpcHandlers({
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
  stats,
}: Services): void {
  // The app has a single window; webContents is the page it shows, which receives the event.
  const sendBackupProgress = (progress: BackupProgress) => {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send(IpcEvents.backupProgress, progress);
    }
  };

  const handlers: Record<keyof typeof IpcChannels, (input: unknown) => unknown> = {
    getAppInfo: createHandler(ipcInputSchemas.getAppInfo, () => ({
      name: app.getName(),
      version: app.getVersion(),
    })),
    listProfiles: createHandler(ipcInputSchemas.listProfiles, () => profiles.list()),
    createProfile: createHandler(ipcInputSchemas.createProfile, (input) => profiles.create(input)),
    renameProfile: createHandler(ipcInputSchemas.renameProfile, ({ profileId, name }) =>
      profiles.rename(profileId, name),
    ),
    // Takes time: an automatic backup of the profile is written first.
    deleteProfile: createAsyncHandler(ipcInputSchemas.deleteProfile, ({ profileId }) =>
      profiles.delete(profileId, sendBackupProgress),
    ),
    openSession: createHandler(ipcInputSchemas.openSession, ({ profileId }) => {
      const { token } = sessions.open(profileId);
      return { token, profile: profiles.get(profileId) };
    }),
    closeSession: createHandler(ipcInputSchemas.closeSession, ({ token }) => sessions.close(token)),
    getGlobalSettings: createHandler(ipcInputSchemas.getGlobalSettings, () => settings.getGlobal()),
    getProfileSettings: createHandler(ipcInputSchemas.getProfileSettings, ({ token }) =>
      settings.getForProfile(sessions.require(token).profileId),
    ),
    setGlobalSetting: createHandler(ipcInputSchemas.setGlobalSetting, ({ setting }) =>
      settings.setGlobal(setting),
    ),
    setProfileSetting: createHandler(ipcInputSchemas.setProfileSetting, ({ token, setting }) =>
      settings.setForProfile(sessions.require(token).profileId, setting),
    ),
    applySettingToAllProfiles: createHandler(
      ipcInputSchemas.applySettingToAllProfiles,
      ({ setting }) => settings.applyToAllProfiles(setting),
    ),
    setNativeTheme: createHandler(ipcInputSchemas.setNativeTheme, ({ theme }) => {
      nativeTheme.themeSource = theme;
    }),
    // The app has a single window.
    getFullScreen: createHandler(ipcInputSchemas.getFullScreen, () =>
      BrowserWindow.getAllWindows().some((window) => window.isFullScreen()),
    ),
    setFullScreen: createHandler(ipcInputSchemas.setFullScreen, ({ fullScreen }) => {
      for (const window of BrowserWindow.getAllWindows()) window.setFullScreen(fullScreen);
    }),
    listItems: createHandler(ipcInputSchemas.listItems, ({ token, kind, search, filter, sort }) =>
      items.list(token, kind, { search, filter, sort }),
    ),
    listItemFilterValues: createHandler(ipcInputSchemas.listItemFilterValues, ({ token, kind }) =>
      items.filterValues(token, kind),
    ),
    listTrash: createHandler(ipcInputSchemas.listTrash, ({ token, kind }) =>
      items.listTrash(token, kind),
    ),
    getItem: createHandler(ipcInputSchemas.getItem, ({ token, id }) => items.get(token, id)),
    createItem: createHandler(
      ipcInputSchemas.createItem,
      ({ token, kind, draft, cover, images, documents }) =>
        items.create(token, kind, draft, { cover, images, documents }),
    ),
    updateItem: createHandler(
      ipcInputSchemas.updateItem,
      ({ token, id, draft, cover, images, documents }) =>
        items.update(token, id, draft, { cover, images, documents }),
    ),
    moveItemToTrash: createHandler(ipcInputSchemas.moveItemToTrash, ({ token, id }) =>
      items.moveToTrash(token, id),
    ),
    moveItemsToTrash: createHandler(ipcInputSchemas.moveItemsToTrash, ({ token, ids }) =>
      items.moveManyToTrash(token, ids),
    ),
    restoreItem: createHandler(ipcInputSchemas.restoreItem, ({ token, id }) =>
      items.restore(token, id),
    ),
    deleteItemPermanently: createHandler(ipcInputSchemas.deleteItemPermanently, ({ token, id }) =>
      items.deletePermanently(token, id),
    ),
    emptyTrash: createHandler(ipcInputSchemas.emptyTrash, ({ token, kind }) =>
      items.emptyTrash(token, kind),
    ),
    listCatalog: createHandler(ipcInputSchemas.listCatalog, ({ token, catalog }) =>
      catalogs.list(token, catalog),
    ),
    createCatalogEntry: createHandler(
      ipcInputSchemas.createCatalogEntry,
      ({ token, catalog, entry }) => catalogs.create(token, catalog, entry),
    ),
    updateCatalogEntry: createHandler(ipcInputSchemas.updateCatalogEntry, ({ token, id, entry }) =>
      catalogs.update(token, id, entry),
    ),
    deleteCatalogEntry: createHandler(ipcInputSchemas.deleteCatalogEntry, ({ token, id }) =>
      catalogs.delete(token, id),
    ),
    mergeCatalogEntries: createHandler(
      ipcInputSchemas.mergeCatalogEntries,
      ({ token, sourceId, targetId }) => catalogs.merge(token, sourceId, targetId),
    ),
    deleteUnusedCatalogEntries: createHandler(
      ipcInputSchemas.deleteUnusedCatalogEntries,
      ({ token, catalog }) => catalogs.deleteUnused(token, catalog),
    ),
    previewCatalogCopy: createHandler(
      ipcInputSchemas.previewCatalogCopy,
      ({ token, sourceProfileId }) => catalogs.previewCopy(token, sourceProfileId),
    ),
    copyCatalogs: createHandler(
      ipcInputSchemas.copyCatalogs,
      ({ token, sourceProfileId, catalogs: chosen }) =>
        catalogs.copyFrom(token, sourceProfileId, chosen),
    ),
    pickImages: createAsyncHandler(
      ipcInputSchemas.pickImages,
      async ({ token, filterName, multiple }) => {
        // A stale session is reported before the dialog opens, not after the user chose.
        sessions.require(token);
        const paths = await chooseImageFiles(filterName, multiple);
        return paths === null ? null : media.prepareMany(token, paths, 'image');
      },
    ),
    pickDocuments: createAsyncHandler(
      ipcInputSchemas.pickDocuments,
      async ({ token, filterName }) => {
        sessions.require(token);
        const paths = await chooseDocumentFiles(filterName);
        return paths === null ? null : media.prepareMany(token, paths, 'document');
      },
    ),
    prepareDroppedFiles: createAsyncHandler(
      ipcInputSchemas.prepareDroppedFiles,
      ({ token, files, expected }) => media.prepareDropped(token, files, expected),
    ),
    openDocument: createAsyncHandler(ipcInputSchemas.openDocument, ({ token, itemId, mediaId }) =>
      media.openDocument(token, itemId, mediaId),
    ),
    showMediaInFolder: createHandler(ipcInputSchemas.showMediaInFolder, (input) =>
      input.kind === 'item'
        ? media.showImageInFolder(input.token, input.itemId, input.mediaId)
        : media.showCollectionCoverInFolder(input.token, input.collectionId),
    ),
    discardImports: createHandler(ipcInputSchemas.discardImports, ({ token, preparedIds }) =>
      media.discardImports(token, preparedIds),
    ),
    listItemMedia: createHandler(ipcInputSchemas.listItemMedia, ({ token, itemId }) =>
      media.list(token, itemId),
    ),
    listCollections: createHandler(ipcInputSchemas.listCollections, ({ token }) =>
      collections.list(token),
    ),
    getCollection: createHandler(ipcInputSchemas.getCollection, ({ token, id }) =>
      collections.get(token, id),
    ),
    createCollection: createHandler(ipcInputSchemas.createCollection, ({ token, name, cover }) =>
      collections.create(token, { name, cover }),
    ),
    updateCollection: createHandler(
      ipcInputSchemas.updateCollection,
      ({ token, id, name, cover }) => collections.update(token, id, { name, cover }),
    ),
    deleteCollection: createHandler(ipcInputSchemas.deleteCollection, ({ token, id }) =>
      collections.delete(token, id),
    ),
    deleteCollections: createHandler(ipcInputSchemas.deleteCollections, ({ token, ids }) =>
      collections.deleteMany(token, ids),
    ),
    listCollectionItems: createHandler(
      ipcInputSchemas.listCollectionItems,
      ({ token, id, kind, search, sort }) =>
        collections.listItems(token, id, { kind, search, sort }),
    ),
    listCollectionMemberIds: createHandler(
      ipcInputSchemas.listCollectionMemberIds,
      ({ token, id }) => collections.memberIds(token, id),
    ),
    listItemCollections: createHandler(ipcInputSchemas.listItemCollections, ({ token, itemId }) =>
      collections.forItem(token, itemId),
    ),
    changeCollectionMemberships: createHandler(
      ipcInputSchemas.changeCollectionMemberships,
      ({ token, add, remove }) => collections.changeMemberships(token, { add, remove }),
    ),
    listBackgrounds: createHandler(ipcInputSchemas.listBackgrounds, () => backgrounds.list()),
    pickBackgrounds: createAsyncHandler(
      ipcInputSchemas.pickBackgrounds,
      async ({ token, filterName }) => {
        // A stale session is reported before the dialog opens, not after the user chose.
        if (token !== null) sessions.require(token);
        const paths = await chooseImageFiles(filterName, true);
        return paths === null ? null : backgrounds.prepareMany(token, paths);
      },
    ),
    importBackground: createHandler(ipcInputSchemas.importBackground, ({ preparedId, choice }) =>
      backgrounds.commitImport(preparedId, choice),
    ),
    discardBackgroundImports: createHandler(
      ipcInputSchemas.discardBackgroundImports,
      ({ preparedIds }) => backgrounds.discardImports(preparedIds),
    ),
    deleteBackground: createHandler(ipcInputSchemas.deleteBackground, ({ id }) =>
      backgrounds.delete(id),
    ),
    showBackgroundInFolder: createHandler(ipcInputSchemas.showBackgroundInFolder, ({ id }) =>
      backgrounds.showInFolder(id),
    ),
    createBackup: createAsyncHandler(
      ipcInputSchemas.createBackup,
      async ({ token, filterName }) => {
        // A stale session is reported before the dialog opens, not after the user chose.
        const suggested = backups.suggestedFileName(token);
        const destination = await chooseBackupDestination(
          filterName,
          join(app.getPath('documents'), suggested),
        );
        return destination === null
          ? null
          : backups.createForSession(token, destination, sendBackupProgress);
      },
    ),
    openBackupsFolder: createAsyncHandler(ipcInputSchemas.openBackupsFolder, () =>
      backups.openAutomaticFolder(),
    ),
    getScheduledBackups: createHandler(ipcInputSchemas.getScheduledBackups, ({ token }) => ({
      lastAt: backups.lastScheduledAt(sessions.require(token).profileId)?.toISOString() ?? null,
    })),
    openScheduledBackupsFolder: createAsyncHandler(
      ipcInputSchemas.openScheduledBackupsFolder,
      ({ token }) => backups.openScheduledFolder(token),
    ),
    restoreBackupAsNewProfile: createAsyncHandler(
      ipcInputSchemas.restoreBackupAsNewProfile,
      async ({ filterName }) => {
        const path = await chooseBackupToRestore(filterName);
        return path === null ? null : restores.restoreAsNew(path, sendBackupProgress);
      },
    ),
    previewBackupRestore: createAsyncHandler(
      ipcInputSchemas.previewBackupRestore,
      async ({ token, filterName }) => {
        // A stale session is reported before the dialog opens, not after the user chose.
        sessions.require(token);
        const path = await chooseBackupToRestore(filterName);
        return path === null ? null : restores.preview(token, path);
      },
    ),
    restoreBackupOverProfile: createAsyncHandler(
      ipcInputSchemas.restoreBackupOverProfile,
      ({ token, restoreId }) => restores.restoreOver(token, restoreId, sendBackupProgress),
    ),
    saveExport: createAsyncHandler(
      ipcInputSchemas.saveExport,
      async ({ token, target, filterName }) => {
        // A stale session is reported before the dialog opens, not after the user chose.
        const suggested = exports.suggestedFileName(token, target);
        const destination = await chooseExportDestination(
          filterName,
          target.format,
          join(app.getPath('documents'), suggested),
        );
        return destination === null ? null : exports.exportForSession(token, target, destination);
      },
    ),
    previewLibraryImport: createAsyncHandler(
      ipcInputSchemas.previewLibraryImport,
      async ({ token, filterName }) => {
        // A stale session is reported before the dialog opens, not after the user chose.
        sessions.require(token);
        const path = await chooseLibraryToImport(filterName);
        return path === null ? null : imports.preview(token, path);
      },
    ),
    previewCsvImport: createAsyncHandler(
      ipcInputSchemas.previewCsvImport,
      async ({ token, kind, filterName }) => {
        // A stale session is reported before the dialog opens, not after the user chose.
        sessions.require(token);
        const path = await chooseCsvToImport(filterName);
        return path === null ? null : imports.previewCsv(token, kind, path);
      },
    ),
    chooseCsvImportRows: createHandler(
      ipcInputSchemas.chooseCsvImportRows,
      ({ token, importId, skipRows }) => imports.chooseCsvRows(token, importId, skipRows),
    ),
    // Takes time: an automatic backup of the profile is written first.
    importLibrary: createAsyncHandler(ipcInputSchemas.importLibrary, ({ token, importId }) =>
      imports.confirm(token, importId, sendBackupProgress),
    ),
    getLibraryStats: createHandler(ipcInputSchemas.getLibraryStats, ({ token, kind }) =>
      stats.get(token, kind),
    ),
  };

  // Only the app's own page may call the main process. Nothing else can show content in the
  // window today (navigation and new windows are blocked); this keeps it so if that changes.
  const pageUrl = appPageUrl();
  for (const [name, handler] of Object.entries(handlers)) {
    const channel = IpcChannels[name as keyof typeof IpcChannels];
    ipcMain.handle(channel, (event, input: unknown) => {
      if (!isTrustedSender(event.senderFrame, pageUrl)) {
        console.warn(`Refused ${channel} from ${event.senderFrame?.url ?? 'a closed frame'}`);
        return forbiddenSender();
      }
      return handler(input);
    });
  }
}
