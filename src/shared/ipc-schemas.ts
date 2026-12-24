/**
 * Validation schemas for every IPC input. Used only by the main process, which never
 * trusts data coming from the renderer. Kept apart from ipc.ts so the sandboxed preload
 * script does not depend on zod (a sandboxed preload cannot load npm packages).
 */
import { z } from 'zod';
import { CATALOGS, ITEM_ROLES } from '../core/catalogs/catalogs';
import { CSV_SEPARATORS } from '../core/export/csv';
import { FILTER_OPERATORS } from '../core/filters/filter-fields';
import type { FilterNode } from '../core/filters/filter-tree';
import {
  COLLECTION_SORT_FIELDS,
  ITEM_SORT_FIELDS,
  SORT_DIRECTIONS,
} from '../core/filters/item-sort';
import { ITEM_STATUSES, RELEASE_FORMATS } from '../core/items/item-draft';
import { IMAGE_STORAGE_CHOICES } from '../core/media/import-rules';
import { ITEM_KINDS } from './content';
import {
  backgroundChoiceSchema,
  languageSchema,
  settingUpdateSchema,
  themeSchema,
} from './settings';

const profileIdSchema = z.uuid();
const sessionTokenSchema = z.uuid();
// Generous upper bound to reject absurd payloads; the real rules live in core/profiles.
const profileNameSchema = z.string().max(200);

// Item input: zod checks the shape and rejects absurd payloads; core/items applies the
// business rules (lengths, dates that exist, kind-specific fields) with translatable errors.
const catalogSchema = z.enum(CATALOGS);
const catalogEntryIdSchema = z.number().int().positive();
const catalogEntryInputSchema = z.object({
  name: z.string().max(1_000),
  aliases: z.array(z.string().max(1_000)).max(500).readonly(),
  scope: z.enum(['movie', 'series']).nullable(),
});

const itemKindSchema = z.enum(ITEM_KINDS);
const itemIdSchema = z.number().int().positive();
const partialDateSchema = z.object({
  year: z.number(),
  month: z.number().optional(),
  day: z.number().optional(),
});
const usageDateSchema = z
  .discriminatedUnion('kind', [
    z.object({ kind: z.literal('known'), date: partialDateSchema }),
    z.object({ kind: z.literal('unknown') }),
  ])
  .nullable();
const entryRefSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('existing'), id: catalogEntryIdSchema }),
  z.object({ kind: z.literal('new'), name: z.string().max(1_000) }),
]);
const relationsSchema = z.partialRecord(
  z.enum(ITEM_ROLES),
  z.array(entryRefSchema).max(5_000).readonly(),
);
const releaseSchema = z.object({ region: entryRefSchema.nullable(), date: partialDateSchema });
const songSchema = z.object({
  title: z.string().max(5_000),
  performers: z.array(entryRefSchema).max(1_000).readonly(),
});
const songListSchema = z.array(songSchema).max(1_000).readonly();
const itemDraftSchema = z.object({
  title: z.string().max(5_000),
  alternateTitles: z.array(z.string().max(5_000)).max(500).readonly(),
  description: z.string().max(500_000),
  notes: z.string().max(500_000),
  isFavorite: z.boolean(),
  rating: z.number().nullable(),
  status: z.enum(ITEM_STATUSES).nullable(),
  isReplay: z.boolean(),
  ownsPhysical: z.boolean(),
  ownsDigital: z.boolean(),
  startedOn: usageDateSchema,
  finishedOn: usageDateSchema,
  minutesPlayed: z.number().nullable(),
  seasonsCount: z.number().nullable(),
  episodesCount: z.number().nullable(),
  releaseFormat: z.enum(RELEASE_FORMATS).nullable(),
  seasonFrom: z.number().nullable(),
  seasonTo: z.number().nullable(),
  relations: relationsSchema,
  releases: z.array(releaseSchema).max(1_000).readonly(),
  songs: z.object({ opening: songListSchema, ending: songListSchema }),
});

// Library queries: zod checks the shape; core/filters checks fields, operators and values
// against the registry, and the limits of the tree.
const filterNodeSchema: z.ZodType<FilterNode> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.object({
      type: z.literal('condition'),
      field: z.string().max(100),
      operator: z.enum(FILTER_OPERATORS),
      value: z.union([z.string().max(100), z.number(), z.boolean(), z.null()]),
    }),
    z.object({
      type: z.literal('group'),
      op: z.enum(['and', 'or']),
      children: z.array(filterNodeSchema).max(1_000).readonly(),
    }),
  ]),
);
const itemSearchSchema = z.object({
  text: z.string().max(1_000),
  untitledLabel: z.string().max(100),
});
const itemSortSchema = z.object({
  field: z.enum(ITEM_SORT_FIELDS),
  direction: z.enum(SORT_DIRECTIONS),
});
// A collection can also be sorted by when each item was added to it.
const collectionItemSortSchema = z.object({
  field: z.enum(COLLECTION_SORT_FIELDS),
  direction: z.enum(SORT_DIRECTIONS),
});

const preparedIdSchema = z.uuid();
const mediaIdSchema = z.number().int().positive();
const imagePlanEntrySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('existing'), mediaId: mediaIdSchema }),
  z.object({
    kind: z.literal('prepared'),
    preparedId: preparedIdSchema,
    choice: z.enum(IMAGE_STORAGE_CHOICES),
  }),
  z.object({ kind: z.literal('use_original'), mediaId: mediaIdSchema }),
]);
const imagePlanSchema = z.array(imagePlanEntrySchema).max(1_000).readonly();
// null removes the cover; left out, it does not change.
const coverPlanSchema = imagePlanEntrySchema.nullable();
// The name is checked by the service (cleanDocumentLabel); here only its size is bounded.
const documentLabelSchema = z.string().max(1_000);
const documentPlanSchema = z
  .array(
    z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('existing'), mediaId: mediaIdSchema, label: documentLabelSchema }),
      z.object({
        kind: z.literal('prepared'),
        preparedId: preparedIdSchema,
        label: documentLabelSchema,
      }),
    ]),
  )
  .max(1_000)
  .readonly();

// The name is checked by the service (normalizeCollectionName); here only its size is bounded.
const collectionIdSchema = z.number().int().positive();
const collectionInputSchema = {
  name: z.string().max(1_000),
  // null removes the cover; left out, it does not change.
  cover: coverPlanSchema.optional(),
};
// An existing collection can also take the cover of one of its items.
const collectionCoverPlanSchema = z
  .union([imagePlanEntrySchema, z.object({ kind: z.literal('item_cover'), itemId: itemIdSchema })])
  .nullable();
const membershipsSchema = z
  .array(z.object({ collectionId: collectionIdSchema, itemId: itemIdSchema }))
  .max(100_000)
  .readonly();

export const ipcInputSchemas = {
  getAppInfo: z.undefined(),
  listProfiles: z.undefined(),
  createProfile: z.object({
    name: profileNameSchema,
    language: languageSchema.optional(),
    background: backgroundChoiceSchema.optional(),
  }),
  renameProfile: z.object({ profileId: profileIdSchema, name: profileNameSchema }),
  deleteProfile: z.object({ profileId: profileIdSchema }),
  openSession: z.object({ profileId: profileIdSchema }),
  closeSession: z.object({ token: sessionTokenSchema }),
  getGlobalSettings: z.undefined(),
  getProfileSettings: z.object({ token: sessionTokenSchema }),
  setGlobalSetting: z.object({ setting: settingUpdateSchema }),
  setProfileSetting: z.object({ token: sessionTokenSchema, setting: settingUpdateSchema }),
  applySettingToAllProfiles: z.object({ setting: settingUpdateSchema }),
  setNativeTheme: z.object({ theme: themeSchema }),
  getFullScreen: z.undefined(),
  setFullScreen: z.object({ fullScreen: z.boolean() }),
  // Without a search, a filter or a sort, the whole library in title order.
  listItems: z.object({
    token: sessionTokenSchema,
    kind: itemKindSchema,
    search: itemSearchSchema.optional(),
    filter: filterNodeSchema.optional(),
    sort: itemSortSchema.optional(),
  }),
  listItemFilterValues: z.object({ token: sessionTokenSchema, kind: itemKindSchema }),
  listTrash: z.object({ token: sessionTokenSchema, kind: itemKindSchema.nullable() }),
  getItem: z.object({ token: sessionTokenSchema, id: itemIdSchema }),
  // `cover` is the item's cover, `images` its whole gallery and `documents` all its
  // documents; left out, they do not change.
  createItem: z.object({
    token: sessionTokenSchema,
    kind: itemKindSchema,
    draft: itemDraftSchema,
    cover: coverPlanSchema.optional(),
    images: imagePlanSchema.optional(),
    documents: documentPlanSchema.optional(),
  }),
  updateItem: z.object({
    token: sessionTokenSchema,
    id: itemIdSchema,
    draft: itemDraftSchema,
    cover: coverPlanSchema.optional(),
    images: imagePlanSchema.optional(),
    documents: documentPlanSchema.optional(),
  }),
  moveItemToTrash: z.object({ token: sessionTokenSchema, id: itemIdSchema }),
  moveItemsToTrash: z.object({
    token: sessionTokenSchema,
    ids: z.array(itemIdSchema).min(1).max(100_000).readonly(),
  }),
  restoreItem: z.object({ token: sessionTokenSchema, id: itemIdSchema }),
  deleteItemPermanently: z.object({ token: sessionTokenSchema, id: itemIdSchema }),
  emptyTrash: z.object({ token: sessionTokenSchema, kind: itemKindSchema.nullable() }),
  listCatalog: z.object({ token: sessionTokenSchema, catalog: catalogSchema }),
  createCatalogEntry: z.object({
    token: sessionTokenSchema,
    catalog: catalogSchema,
    entry: catalogEntryInputSchema,
  }),
  updateCatalogEntry: z.object({
    token: sessionTokenSchema,
    id: catalogEntryIdSchema,
    entry: catalogEntryInputSchema,
  }),
  deleteCatalogEntry: z.object({ token: sessionTokenSchema, id: catalogEntryIdSchema }),
  mergeCatalogEntries: z.object({
    token: sessionTokenSchema,
    sourceId: catalogEntryIdSchema,
    targetId: catalogEntryIdSchema,
  }),
  deleteUnusedCatalogEntries: z.object({ token: sessionTokenSchema, catalog: catalogSchema }),
  previewCatalogCopy: z.object({ token: sessionTokenSchema, sourceProfileId: profileIdSchema }),
  copyCatalogs: z.object({
    token: sessionTokenSchema,
    sourceProfileId: profileIdSchema,
    catalogs: z.array(catalogSchema).min(1).max(CATALOGS.length).readonly(),
  }),
  // The dialog's file-type filter is named in the UI language, which only the UI knows.
  // `multiple` is false for the cover, which is a single image.
  pickImages: z.object({
    token: sessionTokenSchema,
    filterName: z.string().min(1).max(100),
    multiple: z.boolean(),
  }),
  pickDocuments: z.object({ token: sessionTokenSchema, filterName: z.string().min(1).max(100) }),
  // Sent by the preload, never by the UI: each path comes from webUtils.getPathForFile (see
  // DroppedFile). 32 767 characters is the longest path Windows allows.
  prepareDroppedFiles: z.object({
    token: sessionTokenSchema,
    expected: z.enum(['image', 'document']),
    files: z
      .array(z.object({ name: z.string().max(1_000), path: z.string().max(32_767) }))
      .min(1)
      .max(1_000)
      .readonly(),
  }),
  openDocument: z.object({
    token: sessionTokenSchema,
    itemId: itemIdSchema,
    mediaId: mediaIdSchema,
  }),
  showMediaInFolder: z.discriminatedUnion('kind', [
    z.object({
      kind: z.literal('item'),
      token: sessionTokenSchema,
      itemId: itemIdSchema,
      mediaId: mediaIdSchema,
    }),
    z.object({
      kind: z.literal('collection_cover'),
      token: sessionTokenSchema,
      collectionId: collectionIdSchema,
    }),
  ]),
  discardImports: z.object({
    token: sessionTokenSchema,
    preparedIds: z.array(preparedIdSchema).max(1_000).readonly(),
  }),
  listItemMedia: z.object({ token: sessionTokenSchema, itemId: itemIdSchema }),
  listCollections: z.object({ token: sessionTokenSchema }),
  getCollection: z.object({ token: sessionTokenSchema, id: collectionIdSchema }),
  createCollection: z.object({ token: sessionTokenSchema, ...collectionInputSchema }),
  updateCollection: z.object({
    token: sessionTokenSchema,
    id: collectionIdSchema,
    ...collectionInputSchema,
    cover: collectionCoverPlanSchema.optional(),
  }),
  deleteCollection: z.object({ token: sessionTokenSchema, id: collectionIdSchema }),
  deleteCollections: z.object({
    token: sessionTokenSchema,
    ids: z.array(collectionIdSchema).min(1).max(100_000).readonly(),
  }),
  // `kind` null shows every kind; filters by attribute are not offered in collections.
  listCollectionItems: z.object({
    token: sessionTokenSchema,
    id: collectionIdSchema,
    kind: itemKindSchema.nullable(),
    search: itemSearchSchema.optional(),
    sort: collectionItemSortSchema.optional(),
  }),
  listCollectionMemberIds: z.object({ token: sessionTokenSchema, id: collectionIdSchema }),
  listItemCollections: z.object({ token: sessionTokenSchema, itemId: itemIdSchema }),
  changeCollectionMemberships: z.object({
    token: sessionTokenSchema,
    add: membershipsSchema,
    remove: membershipsSchema,
  }),
  listBackgrounds: z.undefined(),
  // Backgrounds can be imported with no profile open (token null).
  pickBackgrounds: z.object({
    token: sessionTokenSchema.nullable(),
    filterName: z.string().min(1).max(100),
  }),
  importBackground: z.object({
    preparedId: preparedIdSchema,
    choice: z.enum(IMAGE_STORAGE_CHOICES),
  }),
  discardBackgroundImports: z.object({
    preparedIds: z.array(preparedIdSchema).max(1_000).readonly(),
  }),
  deleteBackground: z.object({ id: z.number().int().positive() }),
  showBackgroundInFolder: z.object({ id: z.number().int().positive() }),
  // The dialog's file-type filter is named in the UI language, which only the UI knows.
  createBackup: z.object({ token: sessionTokenSchema, filterName: z.string().min(1).max(100) }),
  openBackupsFolder: z.undefined(),
  getScheduledBackups: z.object({ token: sessionTokenSchema }),
  openScheduledBackupsFolder: z.object({ token: sessionTokenSchema }),
  restoreBackupAsNewProfile: z.object({ filterName: z.string().min(1).max(100) }),
  previewBackupRestore: z.object({
    token: sessionTokenSchema,
    filterName: z.string().min(1).max(100),
  }),
  restoreBackupOverProfile: z.object({ token: sessionTokenSchema, restoreId: z.uuid() }),
  saveExport: z.object({
    token: sessionTokenSchema,
    target: z.discriminatedUnion('format', [
      z.object({ format: z.literal('json') }),
      z.object({
        format: z.literal('csv'),
        kind: itemKindSchema,
        separator: z.enum(CSV_SEPARATORS),
      }),
    ]),
    filterName: z.string().min(1).max(100),
  }),
  previewLibraryImport: z.object({
    token: sessionTokenSchema,
    filterName: z.string().min(1).max(100),
  }),
  previewCsvImport: z.object({
    token: sessionTokenSchema,
    kind: itemKindSchema,
    filterName: z.string().min(1).max(100),
  }),
  chooseCsvImportRows: z.object({
    token: sessionTokenSchema,
    importId: z.uuid(),
    // Rows of the spreadsheet; the header is row 1.
    skipRows: z.array(z.number().int().min(2)).max(1_000_000),
  }),
  importLibrary: z.object({ token: sessionTokenSchema, importId: z.uuid() }),
  // `kind` null counts every kind.
  getLibraryStats: z.object({ token: sessionTokenSchema, kind: itemKindSchema.nullable() }),
} as const;

export type IpcInputSchemas = typeof ipcInputSchemas;
