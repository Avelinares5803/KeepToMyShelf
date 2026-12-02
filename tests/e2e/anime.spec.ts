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
const field = (name: string) => page.getByRole('combobox', { name, exact: true });
const option = (name: string) => page.getByRole('listbox').getByText(name, { exact: true });
const chosen = (name: string) =>
  page.getByRole('list', { name: `Elegidos en ${name}` }).locator('.chip > span:first-child');
const detailRow = (label: string) =>
  page.locator('.details__row').filter({
    has: page.locator('dt').getByText(label, { exact: true }),
  });
const seasons = () => page.getByRole('group', { name: 'Temporadas', exact: true });
const panel = () => page.getByRole('region', { name: 'Filtros simples', exact: true });
const section = (name: string) => panel().locator('summary').getByText(name, { exact: true });
const box = (name: string) => panel().getByRole('checkbox', { name, exact: true });
const titles = () => page.locator('.item-card__title');

test.beforeEach(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'ktms-e2e-ñáü-'));
  ({ app, page } = await launchApp(dataDir));
  await button('Español').click();
  await page.getByLabel('Nombre').fill('Ana');
  await button('Crear perfil').click();
  await button('Abrir el perfil de Ana').click();
  await expect(button('Anime')).toBeVisible();
});

test.afterEach(async () => {
  await app?.close();
  rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test('creates an anime with its own fields, roles and wording', async () => {
  await button('Anime').click();
  await expect(heading('Anime (0)')).toBeVisible();
  await button('Añadir').click();
  await expect(heading('Nuevo anime')).toBeVisible();

  await page.getByLabel('Título', { exact: true }).fill('Shingeki no Kyojin');
  await page.getByLabel('Estado').selectOption({ label: 'Terminado' });
  await page.getByLabel('Revisionado').check();
  await page.getByLabel('Formato de emisión').selectOption({ label: 'Serie de TV' });
  await seasons().getByLabel('De', { exact: true }).fill('2');
  await seasons().getByLabel('A', { exact: true }).fill('3');
  await page.getByLabel('Episodios', { exact: true }).fill('22');

  // The anime genres and demographics come with the profile, found by their other names.
  await field('Géneros').fill('mahou');
  await option('Chicas mágicas (Mahou shoujo)').click();
  await expect(chosen('Géneros')).toHaveText('Chicas mágicas');
  await field('Demografías').fill('shounen');
  await option('Shōnen (Shounen)').click();
  for (const [role, name] of [
    ['Obra original', 'Shingeki no Kyojin (manga)'],
    ['Autores de la obra original', 'Hajime Isayama'],
    ['Estudios de animación', 'Wit Studio'],
    ['Actores de voz', 'Yūki Kaji'],
  ] as const) {
    await field(role).fill(name);
    await option(`Crear «${name}»`).click();
  }
  await button('Añadir fecha').click();
  await page.getByRole('group', { name: 'Fecha 1' }).getByLabel('Año').fill('2017');
  await expect(page.getByRole('group', { name: 'Fechas de emisión' })).toBeVisible();

  await button('Guardar').click();
  await expect(heading('Shingeki no Kyojin')).toBeVisible();
  for (const [label, text] of [
    ['Estado', 'Terminado · Revisionado'],
    ['Formato de emisión', 'Serie de TV'],
    ['Temporadas', 'Temporadas 2 a 3'],
    ['Episodios', '22'],
    ['Géneros', 'Chicas mágicas'],
    ['Demografías', 'Shōnen'],
    ['Obra original', 'Shingeki no Kyojin (manga)'],
    ['Autores de la obra original', 'Hajime Isayama'],
    ['Estudios de animación', 'Wit Studio'],
    ['Actores de voz', 'Yūki Kaji'],
    ['Fechas de emisión', '2017'],
  ] as const) {
    await expect(detailRow(label)).toContainText(text);
  }
  // Empty fields are not shown.
  await expect(detailRow('Productoras')).toHaveCount(0);

  // One season ("from 2 to 2") is shown as that season; only "to" is an error.
  await button('Editar').click();
  await seasons().getByLabel('A', { exact: true }).fill('2');
  await button('Guardar').click();
  await expect(detailRow('Temporadas')).toHaveText(/Temporada 2$/);
  await button('Editar').click();
  await expect(seasons().getByLabel('A', { exact: true })).toHaveValue('');
  await seasons().getByLabel('De', { exact: true }).fill('');
  await seasons().getByLabel('A', { exact: true }).fill('3');
  await button('Guardar').click();
  await expect(seasons().getByLabel('De', { exact: true })).toHaveAccessibleDescription(
    'Indica la temporada inicial.',
  );
  await expect(seasons().getByLabel('De', { exact: true })).toBeFocused();

  // The same names in English.
  await button('Cancelar').click();
  await page
    .getByRole('dialog', { name: 'Cambios sin guardar' })
    .getByRole('button', { name: 'Descartar cambios' })
    .click();
  await button('English').click();
  for (const [label, text] of [
    ['Status', 'Completed · Rewatched'],
    ['Release format', 'TV series'],
    ['Seasons', 'Season 2'],
    ['Voice actors', 'Yūki Kaji'],
    ['Air dates', '2017'],
  ] as const) {
    await expect(detailRow(label)).toContainText(text);
  }
});

const song = (name: string) => page.getByRole('group', { name, exact: true });
const songItems = (label: string) => detailRow(label).getByRole('listitem');

test('adds openings and endings with their performers, in the order chosen', async () => {
  seedItems(dataDir, [
    {
      kind: 'anime',
      title: 'Otro',
      entries: [{ role: 'director', catalog: 'person', name: 'LiSA' }],
    },
  ]);
  await button('Anime').click();
  await expect(heading('Anime (1)')).toBeVisible();
  await button('Añadir').click();
  await page.getByLabel('Título', { exact: true }).first().fill('Kimetsu no Yaiba');

  // The performers are people: LiSA already exists, Aimer is created.
  await button('Añadir opening').click();
  await song('Opening 1').getByLabel('Título', { exact: true }).fill('Homura');
  await song('Opening 1').getByRole('combobox', { name: 'Intérpretes', exact: true }).fill('lisa');
  await option('LiSA').click();
  await button('Añadir opening').click();
  await song('Opening 2').getByLabel('Título', { exact: true }).fill('Gurenge');
  await song('Opening 2').getByRole('combobox', { name: 'Intérpretes', exact: true }).fill('Aimer');
  await option('Crear «Aimer»').click();
  await button('Subir el Opening 2').click();
  await expect(song('Opening 1').getByLabel('Título', { exact: true })).toHaveValue('Gurenge');
  await expect(button('Subir el Opening 1')).toBeDisabled();
  await expect(button('Bajar el Opening 2')).toBeDisabled();
  // An empty row is ignored.
  await button('Añadir ending').click();
  await button('Añadir ending').click();
  await song('Ending 1').getByLabel('Título', { exact: true }).fill('From the Edge');

  await button('Guardar').click();
  await expect(heading('Kimetsu no Yaiba')).toBeVisible();
  await expect(songItems('Openings')).toHaveText([
    'Opening 1: Gurenge — Aimer',
    'Opening 2: Homura — LiSA',
  ]);
  await expect(songItems('Endings')).toHaveText(['Ending 1: From the Edge']);

  // A song with performers needs its title.
  await button('Editar').click();
  await expect(song('Ending 2')).toHaveCount(0);
  await song('Opening 2').getByLabel('Título', { exact: true }).fill('');
  await button('Guardar').click();
  const missing = song('Opening 2').getByLabel('Título', { exact: true });
  await expect(missing).toHaveAccessibleDescription('Indica el título de la canción.');
  await expect(missing).toBeFocused();
  await missing.fill('Homura');
  await song('Opening 2').getByRole('button', { name: 'Quitar el Opening 2', exact: true }).click();
  await button('Guardar').click();
  await expect(songItems('Openings')).toHaveText(['Opening 1: Gurenge — Aimer']);

  await button('English').click();
  await expect(songItems('Openings')).toHaveText(['Opening 1: Gurenge — Aimer']);
  await expect(songItems('Endings')).toHaveText(['Ending 1: From the Edge']);
});

test('filters anime by performer and counts the songs as uses of the person', async () => {
  seedItems(dataDir, [
    {
      kind: 'anime',
      title: 'Con LiSA',
      songs: [
        { type: 'opening', title: 'Gurenge', performers: ['LiSA'] },
        { type: 'ending', title: 'From the Edge', performers: ['FictionJunction', 'LiSA'] },
      ],
    },
    {
      kind: 'anime',
      title: 'Con Aimer',
      songs: [{ type: 'ending', title: 'Zankyosanka', performers: ['Aimer'] }],
    },
    { kind: 'anime', title: 'Sin canciones' },
  ]);
  await button('Anime').click();
  await expect(heading('Anime (3)')).toBeVisible();
  await button('Filtros').click();
  await section('Intérpretes').click();
  await box('LiSA').check();
  await expect(titles()).toHaveText(['Con LiSA']);
  await box('Aimer').check();
  await expect(titles()).toHaveText(['Con Aimer', 'Con LiSA']);
  await button('Quitar filtros').first().click();

  await button('Filtros avanzados').click();
  await button('Añadir condición').click();
  await page.getByLabel('Campo', { exact: true }).selectOption({ label: 'Intérpretes' });
  await page.getByLabel('Operador', { exact: true }).selectOption({ label: 'no es' });
  await page.getByLabel('Valor', { exact: true }).click();
  await page.getByRole('option', { name: 'LiSA', exact: true }).click();
  await expect(titles()).toHaveText(['Con Aimer', 'Sin canciones']);

  await button('Catálogos').click();
  await page
    .getByRole('navigation', { name: 'Catálogos' })
    .getByRole('button', { name: 'Personas', exact: true })
    .click();
  const lisa = page.locator('.catalog-list > li').filter({ hasText: /^LiSA/ });
  await expect(lisa).toContainText('1 elemento');
});

const studio = (name: string): SeedEntry => ({ role: 'studio', catalog: 'company', name });

test('filters anime by release format, season and studio', async () => {
  seedItems(dataDir, [
    { kind: 'anime', title: 'Temporada 1', releaseFormat: 'tv', seasonFrom: 1 },
    {
      kind: 'anime',
      title: 'Temporadas 2 a 3',
      releaseFormat: 'tv',
      seasonFrom: 2,
      seasonTo: 3,
      entries: [studio('MAPPA')],
    },
    { kind: 'anime', title: 'La película', releaseFormat: 'movie' },
    { kind: 'anime', title: 'Sin formato', entries: [studio('Wit Studio')] },
    { kind: 'series', title: 'Una serie', seasons: 2 },
  ]);
  await button('Anime').click();
  await expect(heading('Anime (4)')).toBeVisible();
  await button('Filtros').click();
  // A series' number of seasons is not offered: the anime filter is the range.
  await expect(section('Temporadas')).toHaveCount(0);
  await expect(box('Revisionados')).toBeVisible();

  await section('Formato de emisión').click();
  await box('Serie de TV').check();
  await box('Sin indicar').check();
  await expect(titles()).toHaveText(['Sin formato', 'Temporada 1', 'Temporadas 2 a 3']);
  await button('Quitar filtros').first().click();

  // "From 2 to 2" finds everything that includes season 2.
  await section('Temporada').click();
  await expect(panel().getByRole('spinbutton', { name: 'Temporada, hasta' })).toHaveAttribute(
    'placeholder',
    '3',
  );
  await panel().getByRole('spinbutton', { name: 'Temporada, desde', exact: true }).fill('2');
  await panel().getByRole('spinbutton', { name: 'Temporada, hasta', exact: true }).fill('2');
  await expect(titles()).toHaveText(['Temporadas 2 a 3']);
  await button('Quitar filtros').first().click();

  await section('Estudios de animación').click();
  await box('Wit Studio').check();
  await expect(titles()).toHaveText(['Sin formato']);
  await button('Quitar filtros').first().click();

  // The advanced filters offer the release format with "is", "is not" and "not set".
  await button('Filtros avanzados').click();
  await button('Añadir condición').click();
  await page.getByLabel('Campo', { exact: true }).selectOption({ label: 'Formato de emisión' });
  await page.getByLabel('Operador', { exact: true }).selectOption({ label: 'no es' });
  await page.getByLabel('Valor', { exact: true }).selectOption({ label: 'Serie de TV' });
  await expect(titles()).toHaveText(['La película', 'Sin formato']);
  await page.getByLabel('Operador', { exact: true }).selectOption({ label: 'sin indicar' });
  await expect(titles()).toHaveText(['Sin formato']);
});

test('shows the anime catalogs and counts their uses by kind', async () => {
  seedItems(dataDir, [
    { kind: 'anime', title: 'Pokémon', entries: [studio('OLM')] },
    { title: 'Pokémon Rojo' },
  ]);
  await button('Catálogos').click();
  const catalogs = page.getByRole('navigation', { name: 'Catálogos' });
  for (const name of ['Géneros de anime', 'Demografías', 'Obras originales']) {
    await expect(catalogs.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await catalogs.getByRole('button', { name: 'Demografías', exact: true }).click();
  await expect(page.locator('.catalog-list > li')).toHaveText([
    /^Josei/,
    /^Kodomo.*Infantil/,
    /^Seinen/,
    /^Shōjo.*Shoujo/,
    /^Shōnen.*Shounen/,
  ]);

  await catalogs.getByRole('button', { name: 'Empresas', exact: true }).click();
  await page.getByLabel('Mostrar').selectOption({ label: 'Anime' });
  await expect(page.locator('.catalog-list > li')).toHaveCount(1);
  await expect(page.locator('.catalog-list > li')).toContainText('OLM');
  await expect(page.locator('.catalog-list > li')).toContainText('1 elemento');
});
