import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { SongType } from '../../../core/items/item-songs';
import type { CatalogEntrySummary } from '../../../shared/catalogs';
import type { ItemKind } from '../../../shared/content';
import { FieldErrorMessage, invalidProps } from '../../components/FieldErrorMessage';
import { EntryPicker } from './EntryPicker';
import { moveChoice } from './entry-picker';
import { EMPTY_SONG_FIELDS, type SongFields } from './item-form';

interface SongsInputProps {
  type: SongType;
  /** People, the catalog the performers come from. */
  people: readonly CatalogEntrySummary[];
  kind: ItemKind;
  value: readonly SongFields[];
  onChange: (value: SongFields[]) => void;
  /** The error of the title of each row, by row index. */
  titleErrorFor?: (index: number) => string | undefined;
}

/** The openings or the endings of an anime: rows with a title and performers, in order. */
export function SongsInput({
  type,
  people,
  kind,
  value,
  onChange,
  titleErrorFor = () => undefined,
}: SongsInputProps) {
  const { t } = useTranslation();
  const update = (index: number, changes: Partial<SongFields>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...changes } : row)));

  return (
    <fieldset className="fieldset">
      <legend>{t(`items.songs.${type}`)}</legend>
      {value.map((row, index) => (
        <SongRow
          key={index}
          type={type}
          number={index + 1}
          isFirst={index === 0}
          isLast={index === value.length - 1}
          row={row}
          people={people}
          kind={kind}
          titleError={titleErrorFor(index)}
          onChange={(changes) => update(index, changes)}
          onMove={(offset) => onChange(moveChoice(value, index, offset))}
          onRemove={() => onChange(value.filter((_, i) => i !== index))}
        />
      ))}
      <button
        type="button"
        className="button button--ghost"
        onClick={() => onChange([...value, EMPTY_SONG_FIELDS])}
      >
        {t(`items.songs.add.${type}`)}
      </button>
    </fieldset>
  );
}

interface SongRowProps {
  type: SongType;
  number: number;
  isFirst: boolean;
  isLast: boolean;
  row: SongFields;
  people: readonly CatalogEntrySummary[];
  kind: ItemKind;
  titleError: string | undefined;
  onChange: (changes: Partial<SongFields>) => void;
  onMove: (offset: -1 | 1) => void;
  onRemove: () => void;
}

function SongRow({
  type,
  number,
  isFirst,
  isLast,
  row,
  people,
  kind,
  titleError,
  onChange,
  onMove,
  onRemove,
}: SongRowProps) {
  const { t } = useTranslation();
  const id = useId();
  const name = t(`items.songs.row.${type}`, { number });

  return (
    <fieldset className="date-input song-row">
      <legend>{name}</legend>
      <div className="song-row__header">
        <div className="field song-row__title">
          <label htmlFor={`${id}-title`}>{t('items.songs.title')}</label>
          <input
            id={`${id}-title`}
            type="text"
            value={row.title}
            onChange={(event) => onChange({ title: event.target.value })}
            {...invalidProps(`${id}-title-error`, titleError)}
          />
        </div>
        <div className="song-row__actions">
          <button
            type="button"
            className="chip__button"
            aria-label={t('items.songs.moveEarlier', { name })}
            disabled={isFirst}
            onClick={() => onMove(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            className="chip__button"
            aria-label={t('items.songs.moveLater', { name })}
            disabled={isLast}
            onClick={() => onMove(1)}
          >
            ↓
          </button>
          <button
            type="button"
            className="link-button link-button--danger"
            aria-label={t('items.songs.remove', { name })}
            onClick={onRemove}
          >
            {t('items.fields.remove')}
          </button>
        </div>
      </div>
      <FieldErrorMessage id={`${id}-title-error`} message={titleError} />
      <EntryPicker
        label={t('items.songs.performers')}
        entries={people}
        kind={kind}
        value={row.performers}
        onChange={(performers) => onChange({ performers })}
        reorderable
      />
    </fieldset>
  );
}
