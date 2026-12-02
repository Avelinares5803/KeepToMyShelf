import { describe, expect, it } from 'vitest';
import { knownUsageDate, UNKNOWN_USAGE_DATE } from '../../../core/dates/usage-period';
import { ValidationError } from '../../../core/errors';
import { EMPTY_ITEM_DRAFT } from '../../../core/items/item-draft';
import type { ItemDetails } from '../../../shared/items';
import {
  EMPTY_DATE_FIELDS,
  checkItemForm,
  EMPTY_RELEASE_FIELDS,
  hasChanges,
  toFormState,
  toItemDraft,
  type ItemFormCheck,
  type ItemFormState,
} from './item-form';

const EMPTY_FORM = toFormState(null);
const form = (overrides: Partial<ItemFormState>): ItemFormState => ({
  ...EMPTY_FORM,
  ...overrides,
});

function expectCode(run: () => unknown, code: string): void {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).code).toBe(code);
    return;
  }
  expect.fail(`Expected ValidationError with code "${code}"`);
}

const details: ItemDetails = {
  ...EMPTY_ITEM_DRAFT,
  id: 1,
  kind: 'game',
  title: 'Chrono Trigger',
  placeholderNumber: null,
  alternateTitles: ['クロノ・トリガー'],
  description: null,
  notes: 'Final 13',
  rating: 9,
  status: 'completed',
  ownsPhysical: true,
  ownsDigital: true,
  startedOn: knownUsageDate({ year: 1995, month: 3 }),
  finishedOn: UNKNOWN_USAGE_DATE,
  minutesPlayed: 2730,
  relations: {
    developer: [{ id: 7, name: 'Square' }],
    owned_on: [
      { id: 3, name: 'SNES' },
      { id: 4, name: 'PlayStation' },
    ],
  },
  releases: [
    { region: { id: 20, name: 'Japón' }, date: { year: 1995, month: 3, day: 11 } },
    { region: null, date: { year: 1995 } },
  ],
  songs: { opening: [], ending: [] },
  createdAt: '2026-10-25T10:00:00.000Z',
  updatedAt: '2026-10-25T10:00:00.000Z',
  deletedAt: null,
};

describe('item form', () => {
  it('starts empty for a new item and converts to an empty draft', () => {
    expect(toItemDraft('game', EMPTY_FORM)).toEqual(EMPTY_ITEM_DRAFT);
  });

  it('round-trips an existing item through the form', () => {
    const state = toFormState(details);

    expect(state).toMatchObject({
      title: 'Chrono Trigger',
      format: 'both',
      startedOn: { day: '', month: '3', year: '1995', unknown: false },
      finishedOn: { ...EMPTY_DATE_FIELDS, unknown: true },
      hours: '45',
      minutes: '30',
    });
    expect(toItemDraft('game', state)).toEqual({
      ...EMPTY_ITEM_DRAFT,
      title: 'Chrono Trigger',
      alternateTitles: ['クロノ・トリガー'],
      description: '',
      notes: 'Final 13',
      rating: 9,
      status: 'completed',
      ownsPhysical: true,
      ownsDigital: true,
      startedOn: knownUsageDate({ year: 1995, month: 3 }),
      finishedOn: UNKNOWN_USAGE_DATE,
      minutesPlayed: 2730,
      relations: {
        developer: [{ kind: 'existing', id: 7 }],
        owned_on: [
          { kind: 'existing', id: 3 },
          { kind: 'existing', id: 4 },
        ],
      },
      releases: [
        { region: { kind: 'existing', id: 20 }, date: { year: 1995, month: 3, day: 11 } },
        { region: null, date: { year: 1995 } },
      ],
    });
  });

  describe('dates', () => {
    it('builds dates with year, month or day precision', () => {
      const draft = toItemDraft(
        'game',
        form({
          startedOn: { day: '', month: '', year: '2020', unknown: false },
          finishedOn: { day: '14', month: '3', year: '2021', unknown: false },
        }),
      );
      expect(draft.startedOn).toEqual(knownUsageDate({ year: 2020 }));
      expect(draft.finishedOn).toEqual(knownUsageDate({ year: 2021, month: 3, day: 14 }));
    });

    it('requires a year when day or month are given', () => {
      expectCode(
        () => toItemDraft('game', form({ startedOn: { ...EMPTY_DATE_FIELDS, month: '3' } })),
        'date.invalid_year',
      );
    });

    it.each([
      [{ day: '31', month: '4', year: '2021' }, 'date.invalid_day'],
      [{ day: '5', month: '', year: '2021' }, 'date.day_without_month'],
      [{ day: '', month: '', year: '20x1' }, 'date.invalid_year'],
    ])('rejects %j', (parts, code) => {
      expectCode(
        () => toItemDraft('game', form({ startedOn: { ...parts, unknown: false } })),
        code,
      );
    });

    it('ignores the typed parts when the date is marked as unknown', () => {
      const draft = toItemDraft(
        'movie',
        form({ finishedOn: { day: '99', month: '', year: '', unknown: true } }),
      );
      expect(draft.finishedOn).toEqual(UNKNOWN_USAGE_DATE);
    });

    it('rejects an end date before the start date', () => {
      expectCode(
        () =>
          toItemDraft(
            'game',
            form({
              startedOn: { ...EMPTY_DATE_FIELDS, year: '2021' },
              finishedOn: { ...EMPTY_DATE_FIELDS, year: '2020' },
            }),
          ),
        'date.end_before_start',
      );
    });
  });

  describe('kind-specific numbers', () => {
    it('combines hours and minutes for games, treating a blank part as zero', () => {
      expect(toItemDraft('game', form({ hours: '2', minutes: '' })).minutesPlayed).toBe(120);
      expect(toItemDraft('game', form({ hours: '', minutes: '45' })).minutesPlayed).toBe(45);
    });

    it.each([
      [{ hours: '1.5' }, 'item.invalid_hours'],
      [{ hours: '-2' }, 'item.invalid_hours'],
      [{ minutes: '75' }, 'item.invalid_minutes'],
    ])('rejects %j', (fields, code) => {
      expectCode(() => toItemDraft('game', form(fields)), code);
    });

    it('reads seasons and episodes for series only', () => {
      expect(toItemDraft('series', form({ seasons: '3', episodes: '26' }))).toMatchObject({
        seasonsCount: 3,
        episodesCount: 26,
      });
      expect(toItemDraft('movie', form({ seasons: '3', hours: '2' }))).toMatchObject({
        seasonsCount: null,
        minutesPlayed: null,
      });
    });

    it('rejects a series count that is not a whole number', () => {
      expectCode(() => toItemDraft('series', form({ seasons: 'tres' })), 'item.invalid_count');
    });

    it('reads the release format, the range of seasons and the episodes of an anime only', () => {
      const anime = form({
        releaseFormat: 'tv',
        seasonFrom: '2',
        seasonTo: '3',
        seasons: '5',
        episodes: '24',
      });
      expect(toItemDraft('anime', anime)).toMatchObject({
        releaseFormat: 'tv',
        seasonFrom: 2,
        seasonTo: 3,
        seasonsCount: null,
        episodesCount: 24,
      });
      expect(toItemDraft('series', anime)).toMatchObject({
        releaseFormat: null,
        seasonFrom: null,
        seasonTo: null,
        seasonsCount: 5,
      });
    });

    it('round-trips the fields of an anime, one season shown as "from" alone', () => {
      const anime: ItemDetails = {
        ...details,
        kind: 'anime',
        minutesPlayed: null,
        releaseFormat: 'ova',
        seasonFrom: 2,
        seasonTo: null,
        episodesCount: 6,
        relations: {},
      };
      expect(toFormState(anime)).toMatchObject({
        releaseFormat: 'ova',
        seasonFrom: '2',
        seasonTo: '',
        episodes: '6',
      });
      expect(toItemDraft('anime', toFormState(anime))).toMatchObject({
        releaseFormat: 'ova',
        seasonFrom: 2,
        seasonTo: null,
        episodesCount: 6,
      });
    });

    it('marks the part of the range of seasons that is wrong', () => {
      const fields = (overrides: Partial<ItemFormState>) =>
        checkItemForm('anime', form(overrides)).fieldErrors.map(({ field, code }) => [field, code]);
      expect(fields({ seasonTo: '3' })).toEqual([['seasonFrom', 'item.season_from_missing']]);
      expect(fields({ seasonFrom: '3', seasonTo: '2' })).toEqual([
        ['seasonTo', 'item.season_range_reversed'],
      ]);
      expect(fields({ seasonFrom: 'dos' })).toEqual([['seasonFrom', 'item.invalid_season']]);
    });
  });

  describe('relations and release dates', () => {
    it('shows the names of the chosen values and sends only references', () => {
      const state = toFormState(details);
      expect(state.relations.developer).toEqual([{ kind: 'existing', id: 7, name: 'Square' }]);

      const draft = toItemDraft(
        'game',
        form({
          relations: { tag: [{ kind: 'new', name: 'Favoritos' }, ...state.relations.developer!] },
        }),
      );
      expect(draft.relations).toEqual({
        tag: [
          { kind: 'new', name: 'Favoritos' },
          { kind: 'existing', id: 7 },
        ],
      });
    });

    it('ignores empty release rows and builds dates with any precision', () => {
      const draft = toItemDraft(
        'movie',
        form({
          releases: [
            EMPTY_RELEASE_FIELDS,
            { region: { kind: 'new', name: 'Chile' }, day: '', month: '7', year: '2001' },
            { ...EMPTY_RELEASE_FIELDS, year: '2002' },
          ],
        }),
      );
      expect(draft.releases).toEqual([
        { region: { kind: 'new', name: 'Chile' }, date: { year: 2001, month: 7 } },
        { region: null, date: { year: 2002 } },
      ]);
    });

    it('requires a year in a release row that has a region or other parts', () => {
      const region = { kind: 'existing', id: 1, name: 'Japón' } as const;
      expectCode(
        () => toItemDraft('game', form({ releases: [{ ...EMPTY_RELEASE_FIELDS, region }] })),
        'item.release_date_required',
      );
      expectCode(
        () => toItemDraft('game', form({ releases: [{ ...EMPTY_RELEASE_FIELDS, month: '3' }] })),
        'date.invalid_year',
      );
    });
  });

  describe('songs', () => {
    const lisa = { kind: 'existing', id: 30, name: 'LiSA' } as const;
    const anime: ItemDetails = {
      ...details,
      kind: 'anime',
      minutesPlayed: null,
      relations: {},
      songs: {
        opening: [
          { title: 'Gurenge', performers: [{ id: 30, name: 'LiSA' }] },
          { title: 'Instrumental', performers: [] },
        ],
        ending: [{ title: 'From the Edge', performers: [{ id: 31, name: 'FictionJunction' }] }],
      },
    };

    it('round-trips the openings and endings of an anime, in order', () => {
      const state = toFormState(anime);
      expect(state.songs.opening).toEqual([
        { title: 'Gurenge', performers: [lisa] },
        { title: 'Instrumental', performers: [] },
      ]);
      expect(toItemDraft('anime', state).songs).toEqual({
        opening: [
          { title: 'Gurenge', performers: [{ kind: 'existing', id: 30 }] },
          { title: 'Instrumental', performers: [] },
        ],
        ending: [{ title: 'From the Edge', performers: [{ kind: 'existing', id: 31 }] }],
      });
    });

    it('keeps the songs when only the favorite mark changes', () => {
      const draft = toItemDraft('anime', { ...toFormState(anime), isFavorite: true });
      expect(draft.songs.opening).toHaveLength(2);
      expect(draft.songs.ending).toHaveLength(1);
    });

    it('ignores empty rows, and asks for the title of a row with performers', () => {
      const check = checkItemForm(
        'anime',
        form({
          songs: {
            opening: [
              { title: '  ', performers: [] },
              { title: 'Gurenge', performers: [] },
              { title: ' ', performers: [lisa] },
            ],
            ending: [],
          },
        }),
      );
      expect(check.draft).toBeNull();
      // The third row is the second song of the draft: the error goes to the row.
      expect(check.fieldErrors.map(({ field, code }) => ({ field, code }))).toEqual([
        { field: 'songs.opening.2.title', code: 'item.song_title_missing' },
      ]);

      const valid = toItemDraft(
        'anime',
        form({
          songs: {
            opening: [{ title: '', performers: [] }],
            ending: [{ title: 'Fin', performers: [] }],
          },
        }),
      );
      expect(valid.songs).toEqual({ opening: [], ending: [{ title: 'Fin', performers: [] }] });
    });

    it('leaves out the songs of other kinds', () => {
      const withSongs = form({ songs: { opening: [{ title: 'Op', performers: [] }], ending: [] } });
      expect(toItemDraft('series', withSongs).songs).toEqual({ opening: [], ending: [] });
    });
  });

  describe('checking every field at once', () => {
    const fieldsOf = (check: ItemFormCheck) =>
      check.fieldErrors.map(({ field, code }) => ({ field, code }));

    it('returns the draft and no errors when the form is valid', () => {
      expect(checkItemForm('game', toFormState(details))).toEqual({
        draft: toItemDraft('game', toFormState(details)),
        fieldErrors: [],
        otherErrors: [],
      });
    });

    it('marks each wrong field of the form, down to the part of a date', () => {
      const check = checkItemForm(
        'series',
        form({
          title: 'a'.repeat(301),
          alternateTitles: ['Bien', 'Ma\u0000l'],
          startedOn: { day: '31', month: '4', year: '2021', unknown: false },
          finishedOn: { day: '5', month: '', year: '2022', unknown: false },
          seasons: 'tres',
          releases: [
            EMPTY_RELEASE_FIELDS,
            { ...EMPTY_RELEASE_FIELDS, year: '2001' },
            { ...EMPTY_RELEASE_FIELDS, month: '3' },
            { ...EMPTY_RELEASE_FIELDS, region: { kind: 'existing', id: 1, name: 'Japón' } },
          ],
        }),
      );
      expect(check.draft).toBeNull();
      expect(check.otherErrors).toEqual([]);
      expect(fieldsOf(check)).toEqual([
        { field: 'releases.2.year', code: 'date.invalid_year' },
        { field: 'releases.3.year', code: 'item.release_date_required' },
        { field: 'startedOn.day', code: 'date.invalid_day' },
        { field: 'finishedOn.month', code: 'date.day_without_month' },
        { field: 'title', code: 'item.title_too_long' },
        { field: 'seasons', code: 'item.invalid_count' },
        { field: 'alternateTitles.1', code: 'item.alternate_title_invalid_characters' },
      ]);
    });

    it('marks the year of the end date when it is before the start', () => {
      const check = checkItemForm(
        'game',
        form({
          startedOn: { ...EMPTY_DATE_FIELDS, year: '2021' },
          finishedOn: { ...EMPTY_DATE_FIELDS, year: '2020' },
        }),
      );
      expect(fieldsOf(check)).toEqual([
        { field: 'finishedOn.year', code: 'date.end_before_start' },
      ]);
    });

    it('marks hours and minutes separately', () => {
      expect(fieldsOf(checkItemForm('game', form({ hours: '1.5' })))).toEqual([
        { field: 'hours', code: 'item.invalid_hours' },
      ]);
      expect(fieldsOf(checkItemForm('game', form({ minutes: '75' })))).toEqual([
        { field: 'minutes', code: 'item.invalid_minutes' },
      ]);
    });

    it('keeps apart the errors no single field shows', () => {
      const check = checkItemForm(
        'game',
        form({ alternateTitles: Array.from({ length: 51 }, (_, i) => `T${i}`) }),
      );
      expect(check.draft).toBeNull();
      expect(check.fieldErrors).toEqual([]);
      expect(check.otherErrors).toEqual([
        expect.objectContaining({
          field: 'alternateTitles',
          code: 'item.too_many_alternate_titles',
        }),
      ]);
    });
  });

  it('detects unsaved changes', () => {
    const saved = toFormState(details);

    expect(hasChanges(saved, toFormState(details))).toBe(false);
    expect(hasChanges({ ...saved, notes: 'Changed' }, saved)).toBe(true);
  });
});
