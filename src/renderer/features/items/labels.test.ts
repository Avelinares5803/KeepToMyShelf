import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { rolesForKind } from '../../../core/catalogs/catalogs';
import { filterFieldsFor } from '../../../core/filters/filter-fields';
import { ITEM_STATUSES } from '../../../core/items/item-draft';
import { ITEM_KINDS, type ItemKind } from '../../../shared/content';
import en from '../../i18n/locales/en.json';
import es from '../../i18n/locales/es.json';
import {
  datesLabel,
  measureLabel,
  notReplayPluralLabel,
  releasesLabel,
  replayLabel,
  replayPluralLabel,
  roleLabel,
  sheetRoles,
  statusLabel,
} from './labels';

type Tree = { readonly [key: string]: string | Tree };

/** A `t` that reads the locale file and fails on a key it does not have. */
const translator = (locale: Tree) =>
  ((key: string) => {
    const text = key
      .split('.')
      .reduce<string | Tree | undefined>(
        (node, part) => (typeof node === 'object' ? node[part] : undefined),
        locale,
      );
    if (typeof text !== 'string') throw new Error(`Missing translation: ${key}`);
    return text;
  }) as unknown as TFunction;

describe('labels of each kind', () => {
  it.each([
    ['es', es],
    ['en', en],
  ] as const)('translate every wording of every kind (%s)', (_language, locale) => {
    const t = translator(locale);
    for (const kind of ITEM_KINDS) {
      for (const status of ITEM_STATUSES) statusLabel(t, kind, status);
      replayLabel(t, kind);
      replayPluralLabel(t, kind);
      notReplayPluralLabel(t, kind);
      datesLabel(t, kind);
      releasesLabel(t, kind);
      for (const field of filterFieldsFor(kind)) {
        if (field.source.type === 'number') measureLabel(t, kind, field.source.measure);
      }
      for (const role of rolesForKind(kind)) roleLabel(t, kind, role);
      t(`modes.${kind}`);
      t(`items.kind.${kind}`);
      t(`items.new.${kind}`);
      t(`exports.content.${kind}`);
      t(`errors.import.csv_kind_${kind}`);
    }
  });

  it('use the masculine and the wording of broadcasting for anime', () => {
    const t = translator(es);
    const wording = (kind: ItemKind) => [
      statusLabel(t, kind, 'completed'),
      replayLabel(t, kind),
      replayPluralLabel(t, kind),
      datesLabel(t, kind),
      releasesLabel(t, kind),
      measureLabel(t, kind, 'releaseYear'),
      roleLabel(t, kind, 'actor'),
    ];
    expect(wording('anime')).toEqual([
      'Terminado',
      'Revisionado',
      'Revisionados',
      'Fechas de visionado',
      'Fechas de emisión',
      'Año de emisión',
      'Actores de voz',
    ]);
    expect(wording('series')).toEqual([
      'Terminada',
      'Revisionada',
      'Revisionadas',
      'Fechas de visionado',
      'Fechas de estreno',
      'Año de estreno',
      'Reparto',
    ]);
  });

  it('show in the details section only roles that each kind has', () => {
    for (const kind of ITEM_KINDS) {
      const roles = rolesForKind(kind);
      for (const role of sheetRoles(kind)) expect(roles).toContain(role);
    }
  });
});
