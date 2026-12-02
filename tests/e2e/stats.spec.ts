import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { launchApp } from './launch-app';
import { seedItems, type SeedEntry } from './seed-items';

let dataDir: string;
let app: ElectronApplication | undefined;
let page: Page;

const heading = (name: string) => page.getByRole('heading', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const section = (name: string) => page.getByRole('region', { name, exact: true });
/** The rows of the bars of a section, as read aloud ("Terminados: 2 (50 %)"). */
const bars = (name: string) => section(name).getByRole('listitem');
/** The number of a figure of a section, by its exact label. */
const figure = (sectionName: string, label: string) =>
  section(sectionName)
    .locator('.stat-tile')
    .filter({ has: page.locator('dt', { hasText: new RegExp(`^${label}$`) }) })
    .locator('dd');

const genre = (name: string): SeedEntry => ({ role: 'genre', catalog: 'game_genre', name });
const screenGenre = (name: string): SeedEntry => ({ role: 'genre', catalog: 'screen_genre', name });
const animeGenre = (name: string): SeedEntry => ({ role: 'genre', catalog: 'anime_genre', name });
const owned = (name: string): SeedEntry => ({ role: 'owned_on', catalog: 'platform', name });

test.beforeEach(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'ktms-e2e-ñáü-'));
  ({ app, page } = await launchApp(dataDir));
  await button('Español').click();
  await page.getByLabel('Nombre').fill('Ana');
  await button('Crear perfil').click();
  await button('Abrir el perfil de Ana').click();
  await expect(button('Videojuegos')).toBeVisible();
});

test.afterEach(async () => {
  await app?.close();
  rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test('says there is nothing to count in an empty library', async () => {
  await button('Estadísticas').click();
  await expect(heading('Estadísticas')).toBeVisible();
  await expect(
    page.getByText('Todavía no hay nada que contar. Las estadísticas no cuentan la papelera.'),
  ).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Ruta de navegación' })).toContainText(
    'Estadísticas',
  );
});

test('sums up the library, by kind, without the trash', async () => {
  seedItems(dataDir, [
    {
      title: 'Zelda',
      status: 'completed',
      finishedOn: '2021-03-14',
      rating: 10,
      minutesPlayed: 90,
      favorite: true,
      physical: true,
      digital: true,
      entries: [genre('Aventura uno'), owned('Consola uno')],
    },
    {
      title: 'Metroid',
      status: 'completed',
      finishedOn: 'unknown',
      rating: 7,
      minutesPlayed: 30,
      entries: [genre('Aventura uno'), genre('Acción uno'), owned('Consola uno')],
    },
    { title: 'Tetris', status: 'abandoned', finishedOn: '2022' },
    {
      kind: 'movie',
      title: 'Alien',
      status: 'completed',
      finishedOn: '2021',
      replay: true,
      entries: [screenGenre('Terror uno')],
    },
    {
      kind: 'anime',
      title: 'Lain',
      status: 'abandoned',
      replay: true,
      entries: [animeGenre('Mecha uno')],
    },
  ]);

  await button('Estadísticas').click();
  await expect(page.getByLabel('Mostrar')).toHaveValue('all');
  await expect(figure('Resumen', 'Total')).toHaveText('5');
  await expect(figure('Resumen', 'Videojuegos')).toHaveText('3');
  await expect(figure('Resumen', 'Películas')).toHaveText('1');
  await expect(figure('Resumen', 'Anime')).toHaveText('1');
  await expect(figure('Resumen', 'Rejugados o revisionados')).toHaveText('2');
  await expect(figure('Resumen', 'Físico')).toHaveText('1');
  await expect(bars('Estados')).toHaveText([
    'Por empezar: 0 (0 %)',
    'En curso: 0 (0 %)',
    'Terminados: 3 (60 %)',
    'Abandonados: 2 (40 %)',
    'Sin estado: 0 (0 %)',
  ]);
  await expect(section('Valoraciones')).toContainText('Media: 4,3 de 5 estrellas');
  await expect(bars('Valoraciones').first()).toHaveText('5 estrellas: 1 (20 %)');
  await expect(bars('Valoraciones').last()).toHaveText('Sin valorar: 3 (60 %)');
  await expect(figure('Horas jugadas', 'Tiempo total')).toHaveText('02:00');
  await expect(figure('Horas jugadas', 'Media por juego')).toHaveText('01:00');
  await expect(bars('Terminados por año')).toHaveText(['2021: 2']);
  await expect(section('Terminados por año')).toContainText('Terminados sin fecha de fin: 1');
  await expect(bars('Géneros de videojuegos')).toHaveText(['Aventura uno: 2', 'Acción uno: 1']);
  await expect(bars('Géneros de películas y series')).toHaveText(['Terror uno: 1']);
  await expect(bars('Géneros de anime')).toHaveText(['Mecha uno: 1']);
  await expect(bars('Mis plataformas')).toHaveText(['Consola uno: 2']);

  // Anime: its own genres, and its wording in the masculine.
  await page.getByLabel('Mostrar').selectOption('anime');
  await expect(figure('Resumen', 'Revisionados')).toHaveText('1');
  await expect(bars('Estados').nth(3)).toHaveText('Abandonado: 1 (100 %)');
  await expect(bars('Géneros')).toHaveText(['Mecha uno: 1']);
  await expect(section('Géneros de películas y series')).toHaveCount(0);
  await expect(section('Horas jugadas')).toHaveCount(0);

  // One kind: its own wording, and only its sections.
  await page.getByLabel('Mostrar').selectOption('movie');
  await expect(figure('Resumen', 'Total')).toHaveText('1');
  await expect(figure('Resumen', 'Revisionadas')).toHaveText('1');
  await expect(bars('Estados').nth(2)).toHaveText('Terminada: 1 (100 %)');
  await expect(bars('Géneros')).toHaveText(['Terror uno: 1']);
  await expect(section('Horas jugadas')).toHaveCount(0);
  await expect(section('Mis plataformas')).toHaveCount(0);

  // An item sent to the trash is no longer counted.
  await button('Volver').click();
  await button('Videojuegos').click();
  await button('Metroid').click();
  await button('Eliminar').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click();
  await expect(heading('Videojuegos (2)')).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Ruta de navegación' })
    .getByRole('button', { name: 'Ana', exact: true })
    .click();
  await button('Estadísticas').click();
  // The kind chosen is kept until the profile is closed.
  await expect(page.getByLabel('Mostrar')).toHaveValue('movie');
  await page.getByLabel('Mostrar').selectOption('all');
  await expect(figure('Resumen', 'Total')).toHaveText('4');
  await expect(bars('Géneros de videojuegos')).toHaveText(['Aventura uno: 1']);
  await expect(bars('Mis plataformas')).toHaveText(['Consola uno: 1']);
  await expect(figure('Horas jugadas', 'Tiempo total')).toHaveText('01:30');
  await expect(section('Terminados por año')).not.toContainText('sin fecha');
});

test('opens the library with exactly the items a row or a figure counts', async () => {
  seedItems(dataDir, [
    {
      title: 'Zelda',
      status: 'completed',
      finishedOn: '2021-03-14',
      rating: 10,
      favorite: true,
      physical: true,
      entries: [genre('Aventura uno'), owned('Consola uno')],
    },
    {
      title: 'Metroid',
      status: 'completed',
      finishedOn: 'unknown',
      rating: 7,
      entries: [genre('Aventura uno'), genre('Acción uno'), owned('Consola dos')],
    },
    // Ended in 2021, but not completed.
    { title: 'Tetris', status: 'abandoned', finishedOn: '2021' },
    { title: 'Pong', rating: 7, digital: true },
    // Another library.
    { kind: 'movie', title: 'Alien', status: 'completed', finishedOn: '2021', rating: 7 },
  ]);
  const titles = page.locator('.item-card__title');
  const panel = page.getByRole('region', { name: 'Filtros simples', exact: true });
  const show = page.getByLabel('Mostrar');

  // With every kind, it is not known which library to open: nothing can be pressed.
  await button('Estadísticas').click();
  await expect(page.getByText(/^Elige un tipo en «Mostrar» para pulsar una fila/)).toBeVisible();
  await expect(page.locator('.stats__grid').getByRole('button')).toHaveCount(0);

  await show.selectOption('game');
  await expect(page.getByText(/^Elige un tipo/)).toHaveCount(0);
  // Rows with nothing in them cannot be pressed either.
  await expect(section('Estados').getByRole('button')).toHaveCount(3);
  await expect(bars('Estados').first()).toHaveText('Por empezar: 0 (0 %)');

  /** Presses a row (or figure) and checks the library it opens, then goes back. */
  const pressAndExpect = async (sectionName: string, name: string, expected: string[]) => {
    await section(sectionName).getByRole('button', { name, exact: true }).click();
    await expect(heading(`Videojuegos (${expected.length})`)).toBeVisible();
    await expect(titles).toHaveText(expected);
    await expect(panel).toBeVisible();
    await button('Volver').click();
    await expect(heading('Estadísticas')).toBeVisible();
    // The kind chosen is kept on return.
    await expect(show).toHaveValue('game');
  };

  // Completed in 2021: the status and the end year.
  await section('Terminados por año').getByRole('button', { name: '2021: 1', exact: true }).click();
  await expect(titles).toHaveText(['Zelda']);
  await expect(button('Filtros (3)')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Ruta de navegación' })).toContainText(
    'Estadísticas',
  );
  await button('Volver').click();
  await expect(show).toHaveValue('game');

  await pressAndExpect('Valoraciones', '3,5 estrellas: 2 (50 %)', ['Metroid', 'Pong']);
  await pressAndExpect('Valoraciones', 'Sin valorar: 1 (25 %)', ['Tetris']);
  await pressAndExpect('Estados', 'Sin estado: 1 (25 %)', ['Pong']);
  await pressAndExpect('Estados', 'Terminado: 2 (50 %)', ['Metroid', 'Zelda']);
  await pressAndExpect('Géneros', 'Aventura uno: 2', ['Metroid', 'Zelda']);
  await pressAndExpect('Mis plataformas', 'Consola uno: 1', ['Zelda']);
  await pressAndExpect('Resumen', 'Favoritos 1', ['Zelda']);
  await pressAndExpect('Resumen', 'Digital 1', ['Pong']);
  // Favorites, physical and digital can; the total, the replays (none) and the hours cannot.
  await expect(section('Resumen').getByRole('button')).toHaveCount(3);
  await expect(section('Horas jugadas').getByRole('button')).toHaveCount(0);

  // The kind chosen is kept until the profile is closed, also through the mode selection.
  await page
    .getByRole('navigation', { name: 'Ruta de navegación' })
    .getByRole('button', { name: 'Ana', exact: true })
    .click();
  await button('Estadísticas').click();
  await expect(show).toHaveValue('game');
});

test('replaces the simple filters and the search, keeping the advanced filters', async () => {
  seedItems(dataDir, [
    { title: 'Zelda', favorite: true, entries: [genre('Aventura uno')] },
    { title: 'Metroid', replay: true, entries: [genre('Aventura uno')] },
    { title: 'Tetris', favorite: true },
  ]);
  const titles = page.locator('.item-card__title');

  // The games library, with a search, a simple filter and an advanced one in use.
  await button('Videojuegos').click();
  await page.getByLabel('Buscar por título', { exact: true }).fill('zzz');
  await button('Filtros').click();
  await page.getByRole('checkbox', { name: 'Rejugados', exact: true }).check();
  await button('Filtros avanzados').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Usar filtros avanzados' }).click();
  await button('Añadir condición').click();
  await page.getByLabel('Campo', { exact: true }).selectOption({ label: 'Géneros' });
  await page.getByLabel('Valor', { exact: true }).click();
  await page.getByRole('option', { name: 'Aventura uno', exact: true }).click();
  await expect(button('Filtros (1)')).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Ruta de navegación' })
    .getByRole('button', { name: 'Ana', exact: true })
    .click();
  await button('Estadísticas').click();
  await page.getByLabel('Mostrar').selectOption('game');
  await section('Resumen').getByRole('button', { name: 'Favoritos 2', exact: true }).click();

  // Only "Favorite", in the simple filters, which apply; the advanced ones are kept.
  await expect(titles).toHaveText(['Tetris', 'Zelda']);
  await expect(page.getByLabel('Buscar por título', { exact: true })).toHaveValue('');
  await expect(button('Filtros simples (1)')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('Filtros avanzados (1)')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('checkbox', { name: 'Favoritos', exact: true })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Rejugados', exact: true })).not.toBeChecked();
});

test('shows the ten most used genres, and all of them on request', async () => {
  seedItems(
    dataDir,
    Array.from({ length: 12 }, (_, index) => ({
      title: `Juego ${index + 1}`,
      entries: [genre(`Género ${String(index + 1).padStart(2, '0')}`)],
    })),
  );

  await button('Estadísticas').click();
  await page.getByLabel('Mostrar').selectOption('game');
  await expect(bars('Géneros')).toHaveCount(10);
  await expect(bars('Géneros').first()).toHaveText('Género 01: 1');
  await button('Ver todos (12)').click();
  await expect(bars('Géneros')).toHaveCount(12);
  await expect(button('Ver menos')).toHaveAttribute('aria-expanded', 'true');
  await button('Ver menos').click();
  await expect(bars('Géneros')).toHaveCount(10);
});
