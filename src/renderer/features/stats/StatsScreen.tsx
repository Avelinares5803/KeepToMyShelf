import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDuration } from '../../../core/items/duration';
import { ITEM_STATUSES } from '../../../core/items/item-draft';
import { ratingToStars } from '../../../core/items/rating';
import { ITEM_KINDS, type ItemKind } from '../../../shared/content';
import type { CountedValue, LibraryStats } from '../../../shared/stats';
import { errorMessage } from '../../lib/ipc';
import { useLoad } from '../../lib/use-load';
import { useStarsText } from '../items/StarRating';
import type { SimpleFilters } from '../library/simple-filters';
import { statsFilters, type StatsTarget } from './stats-filters';

/** What "Show" counts: one kind, or every kind. */
export type StatsSelection = ItemKind | 'all';

/** How many values of a long list (genres, platforms) show until "Show all" is pressed. */
const TOP_VALUES = 10;

interface StatsScreenProps {
  token: string;
  /** Kept by the app, so it is still chosen on return from the library. */
  selection: StatsSelection;
  onSelectionChange: (selection: StatsSelection) => void;
  /** Opens the library of `kind` with only those simple filters. */
  onOpenLibrary: (kind: ItemKind, filters: SimpleFilters) => void;
}

/**
 * Totals and bars of the open profile's library, of one kind or of every kind. With one kind,
 * pressing a row or a figure opens its library with exactly the items it counts. With every
 * kind it is not known which library to open, so nothing can be pressed.
 */
export function StatsScreen({
  token,
  selection,
  onSelectionChange,
  onOpenLibrary,
}: StatsScreenProps) {
  const { t } = useTranslation();
  const selectId = useId();
  const kind = selection === 'all' ? null : selection;
  const stats = useLoad(() => window.api.stats.get({ token, kind }), [token, kind]);
  const open =
    kind === null ? null : (target: StatsTarget) => onOpenLibrary(kind, statsFilters(target));

  return (
    <section className="stats">
      <header className="library__header">
        <h1>{t('stats.title')}</h1>
        <div className="library__actions">
          <div className="inline-field">
            <label htmlFor={selectId}>{t('stats.show')}</label>
            <select
              id={selectId}
              value={selection}
              onChange={(event) => onSelectionChange(event.target.value as StatsSelection)}
            >
              <option value="all">{t('stats.all')}</option>
              {ITEM_KINDS.map((each) => (
                <option key={each} value={each}>
                  {t(`modes.${each}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {stats.error !== null && (
        <p className="banner banner--error" role="alert">
          {errorMessage(t, stats.error)}
        </p>
      )}
      {stats.data?.total === 0 && <p className="muted">{t('stats.empty')}</p>}
      {stats.data && stats.data.total > 0 && (
        <>
          {kind === null && <p className="muted stats__hint">{t('stats.pickKind')}</p>}
          <StatsSections stats={stats.data} kind={kind} open={open} />
        </>
      )}
    </section>
  );
}

/** The texts of each kind: movies and series share theirs ("screen"); anime is masculine. */
type Wording = 'game' | 'screen' | 'anime' | 'all';

const WORDING: Readonly<Record<ItemKind, Wording>> = {
  game: 'game',
  movie: 'screen',
  series: 'screen',
  anime: 'anime',
};

/** Opens the library with what a row counts; null when nothing can be pressed. */
type OpenTarget = ((target: StatsTarget) => void) | null;

function StatsSections({
  stats,
  kind,
  open,
}: {
  stats: LibraryStats;
  kind: ItemKind | null;
  open: OpenTarget;
}) {
  const { t, i18n } = useTranslation();
  const formatStars = useStarsText();
  const wording: Wording = kind === null ? 'all' : WORDING[kind];
  const number = (value: number) => value.toLocaleString(i18n.language);
  const statusLabel = (status: (typeof ITEM_STATUSES)[number]) =>
    wording === 'all' ? t(`stats.status.${status}`) : t(`items.status.${wording}.${status}`);
  const finishedCount = stats.statuses.completed;
  const openable = (count: number, target: StatsTarget) => opener(open, count, target);

  return (
    <div className="stats__grid">
      <StatsSection title={t('stats.sections.summary')}>
        <dl className="stat-tiles">
          <Tile label={t('stats.summary.total')} value={number(stats.total)} />
          {kind === null &&
            ITEM_KINDS.map((each) => (
              <Tile key={each} label={t(`modes.${each}`)} value={number(stats.byKind[each])} />
            ))}
          <Tile
            label={t('stats.summary.favorites')}
            value={number(stats.favorites)}
            onOpen={openable(stats.favorites, { type: 'favorites' })}
          />
          <Tile
            label={t(`stats.summary.replays.${wording}`)}
            value={number(stats.replays)}
            onOpen={openable(stats.replays, { type: 'replays' })}
          />
          <Tile
            label={t('items.format.physical')}
            value={number(stats.physical)}
            onOpen={openable(stats.physical, { type: 'format', format: 'physical' })}
          />
          <Tile
            label={t('items.format.digital')}
            value={number(stats.digital)}
            onOpen={openable(stats.digital, { type: 'format', format: 'digital' })}
          />
        </dl>
      </StatsSection>

      <StatsSection title={t('stats.sections.statuses')}>
        <Bars
          total={stats.total}
          open={open}
          rows={[
            ...ITEM_STATUSES.map((status) => ({
              key: status,
              label: statusLabel(status),
              count: stats.statuses[status],
              target: { type: 'status', status } as const,
            })),
            {
              key: 'none',
              label: t('stats.status.none'),
              count: stats.statuses.none,
              target: { type: 'status', status: 'none' },
            },
          ]}
        />
      </StatsSection>

      <StatsSection title={t('stats.sections.ratings')}>
        {stats.ratings.average !== null && (
          <p className="stats__lead">
            {t('stats.ratings.average', {
              stars: formatStars(Math.round(ratingToStars(stats.ratings.average) * 10) / 10),
            })}
          </p>
        )}
        <Bars
          total={stats.total}
          open={open}
          rows={[
            // The highest rating first, as in most rating charts.
            ...stats.ratings.counts
              .map((count, index): BarRow => {
                const stars = ratingToStars(index + 1);
                return {
                  key: String(index + 1),
                  label: t('items.rating.set', { count: stars, stars: formatStars(stars) }),
                  count,
                  target: { type: 'rating', rating: index + 1 },
                };
              })
              .reverse(),
            {
              key: 'unrated',
              label: t('stats.ratings.unrated'),
              count: stats.ratings.unrated,
              target: { type: 'rating', rating: null },
            },
          ]}
        />
      </StatsSection>

      {stats.played !== null && (
        <StatsSection title={t('stats.sections.played')}>
          <dl className="stat-tiles">
            <Tile label={t('stats.played.total')} value={formatDuration(stats.played.minutes)} />
            <Tile label={t('stats.played.games')} value={number(stats.played.games)} />
            {stats.played.games > 0 && (
              <Tile
                label={t('stats.played.average')}
                value={formatDuration(Math.round(stats.played.minutes / stats.played.games))}
              />
            )}
          </dl>
        </StatsSection>
      )}

      <StatsSection title={t('stats.sections.finished')}>
        {stats.finishedByYear.length > 0 ? (
          <Bars
            open={open}
            rows={stats.finishedByYear.map(({ year, count }) => ({
              key: String(year),
              label: String(year),
              count,
              target: { type: 'finishedIn', year },
            }))}
          />
        ) : (
          finishedCount === 0 && <p className="muted">{t('stats.finished.none')}</p>
        )}
        {stats.finishedWithoutDate > 0 && (
          <p className="muted">
            {t('stats.finished.withoutDate', { count: stats.finishedWithoutDate })}
          </p>
        )}
      </StatsSection>

      {stats.gameGenres !== null && (
        <ValuesSection
          title={kind === null ? t('stats.sections.gameGenres') : t('stats.sections.genres')}
          values={stats.gameGenres}
          role="genre"
          open={open}
        />
      )}
      {stats.screenGenres !== null && (
        <ValuesSection
          title={kind === null ? t('stats.sections.screenGenres') : t('stats.sections.genres')}
          values={stats.screenGenres}
          role="genre"
          open={open}
        />
      )}
      {stats.animeGenres !== null && (
        <ValuesSection
          title={kind === null ? t('stats.sections.animeGenres') : t('stats.sections.genres')}
          values={stats.animeGenres}
          role="genre"
          open={open}
        />
      )}
      {stats.platforms !== null && (
        <ValuesSection
          title={t('items.roles.owned_on')}
          values={stats.platforms}
          role="platform"
          open={open}
        />
      )}
    </div>
  );
}

/** What pressing a row or figure does: nothing with every kind, or with nothing to show. */
function opener(open: OpenTarget, count: number, target: StatsTarget): (() => void) | undefined {
  return open !== null && count > 0 ? () => open(target) : undefined;
}

function StatsSection({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId();
  return (
    <section className="stats__section" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      {children}
    </section>
  );
}

/**
 * A figure, with its label above. When it can be pressed, the number is a button named after
 * both ("Favorites 12") that covers the whole figure; a `dt` cannot go inside a button.
 */
function Tile({ label, value, onOpen }: { label: string; value: string; onOpen?: () => void }) {
  const { t } = useTranslation();
  const labelId = useId();
  const valueId = useId();
  return (
    <div className={onOpen ? 'stat-tile stat-tile--button' : 'stat-tile'}>
      <dt id={labelId}>{label}</dt>
      <dd>
        {onOpen ? (
          <button
            type="button"
            id={valueId}
            className="stat-tile__button"
            aria-labelledby={`${labelId} ${valueId}`}
            title={t('stats.openInLibrary')}
            onClick={onOpen}
          >
            {value}
          </button>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

interface BarRow {
  readonly key: string;
  readonly label: string;
  readonly count: number;
  /** What the library shows when the row is pressed. */
  readonly target?: StatsTarget;
}

/**
 * One bar per row, as long as its count compared with the largest one. The text says it all
 * ("Completed 42 (35 %)"); the bar only draws it, so screen readers skip it. With `total`, each
 * row also shows its share of it. A row with a target and some items is a button, named by
 * that same text, that opens the library with them.
 */
function Bars({
  rows,
  total,
  open = null,
}: {
  rows: readonly BarRow[];
  total?: number;
  open?: OpenTarget;
}) {
  const { t, i18n } = useTranslation();
  const largest = Math.max(...rows.map((row) => row.count), 0);
  const percent = new Intl.NumberFormat(i18n.language, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  return (
    <ul className="stat-bars">
      {rows.map(({ key, label, count, target }) => {
        const share = total !== undefined && total > 0 ? ` (${percent.format(count / total)})` : '';
        const value = count.toLocaleString(i18n.language);
        const content = (
          <>
            <span className="stat-bars__label">
              {label}
              <span className="visually-hidden">: </span>
            </span>
            <span className="stat-bars__value">
              {value}
              {share !== '' && <span className="muted">{share}</span>}
            </span>
            <span className="stat-bars__track" aria-hidden="true">
              {count > 0 && (
                // Never thinner than a sliver, so a count of 1 next to 1 000 still shows.
                <span
                  className="stat-bars__fill"
                  style={{ width: `max(0.25rem, ${(count / largest) * 100}%)` }}
                />
              )}
            </span>
          </>
        );
        const onOpen = target && opener(open, count, target);
        return onOpen ? (
          <li key={key}>
            <button
              type="button"
              className="stat-bars__row stat-bars__row--button"
              // Inside a button, the label and the number would be read apart ("2021 : 1").
              aria-label={`${label}: ${value}${share}`}
              title={t('stats.openInLibrary')}
              onClick={onOpen}
            >
              {content}
            </button>
          </li>
        ) : (
          <li key={key} className="stat-bars__row">
            {content}
          </li>
        );
      })}
    </ul>
  );
}

/** Catalog values, the most used first: the first ten, or all of them. */
function ValuesSection({
  title,
  values,
  role,
  open,
}: {
  title: string;
  values: readonly CountedValue[];
  /** How the library filters by these values. */
  role: 'genre' | 'platform';
  open: OpenTarget;
}) {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const listId = useId();
  const shown = showAll ? values : values.slice(0, TOP_VALUES);
  return (
    <StatsSection title={title}>
      {values.length === 0 ? (
        <p className="muted">{t('stats.noValues')}</p>
      ) : (
        <div id={listId}>
          <Bars
            open={open}
            rows={shown.map(({ id, name, count }) => ({
              key: String(id),
              label: name,
              count,
              target: { type: role, id },
            }))}
          />
        </div>
      )}
      {values.length > TOP_VALUES && (
        <button
          type="button"
          className="link-button"
          aria-expanded={showAll}
          aria-controls={listId}
          onClick={() => setShowAll((current) => !current)}
        >
          {showAll ? t('stats.showFewer') : t('stats.showAll', { count: values.length })}
        </button>
      )}
    </StatsSection>
  );
}
