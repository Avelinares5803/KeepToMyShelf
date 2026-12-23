import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type ElectronApplication, type Page } from '@playwright/test';
import { launchApp } from './launch-app';
import { seedCollections, seedItems } from './seed-items';

let dataDir: string;
let app: ElectronApplication | undefined;
let page: Page;

const heading = (name: string) => page.getByRole('heading', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const itemCard = (title: string) =>
  page.locator('.item-grid').getByRole('button', { name: new RegExp(`^${title}`) });
const itemHeading = (title: string) => heading(title);

test.beforeEach(async () => {
  dataDir = mkdtempSync(join(tmpdir(), 'ktms-e2e-ñáü-'));
  ({ app, page } = await launchApp(dataDir));
  await button('Español').click();
  await page.getByLabel('Nombre').fill('Ana');
  await button('Crear perfil').click();
  await button('Abrir el perfil de Ana').click();
});

test.afterEach(async () => {
  await app?.close();
  rmSync(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test('navigates circularly through the filtered library results with buttons and keys', async () => {
  seedItems(dataDir, [{ title: 'Alpha match' }, { title: 'Middle' }, { title: 'Omega match' }]);

  await button('Videojuegos').click();
  const search = page.getByRole('searchbox', { name: 'Buscar por título', exact: true });
  await search.fill('match');
  await expect(heading('Videojuegos (2)')).toBeVisible();
  await itemCard('Alpha match').click();
  await expect(itemHeading('Alpha match')).toBeVisible();

  await button('Elemento siguiente').click();
  await expect(itemHeading('Omega match')).toBeVisible();
  await button('Elemento siguiente').click();
  await expect(itemHeading('Alpha match')).toBeVisible();

  await page.keyboard.press('ArrowLeft');
  await expect(itemHeading('Omega match')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(itemHeading('Alpha match')).toBeVisible();

  await button('Volver').click();
  await expect(heading('Videojuegos (2)')).toBeVisible();
  await expect(search).toHaveValue('match');
  await expect(itemCard('Middle')).toHaveCount(0);
});

test('navigates through the searched results of a collection', async () => {
  seedItems(dataDir, [{ title: 'Alpha match' }, { title: 'Middle' }, { title: 'Omega match' }]);
  seedCollections(dataDir, [
    { name: 'Favoritos', items: ['Alpha match', 'Middle', 'Omega match'] },
  ]);

  await button('Colecciones').click();
  await button('Favoritos 3 elementos').click();
  const search = page.getByRole('searchbox', { name: 'Buscar por título', exact: true });
  await search.fill('match');
  await expect(heading('Favoritos (2)')).toBeVisible();
  await itemCard('Alpha match').click();
  await expect(itemHeading('Alpha match')).toBeVisible();

  await page.keyboard.press('ArrowRight');
  await expect(itemHeading('Omega match')).toBeVisible();
  await button('Elemento siguiente').click();
  await expect(itemHeading('Alpha match')).toBeVisible();
  await button('Volver').click();
  await expect(heading('Favoritos (2)')).toBeVisible();
  await expect(search).toHaveValue('match');
});

test('does not show navigation controls for a single result', async () => {
  seedItems(dataDir, [{ title: 'Only item' }]);
  await button('Videojuegos').click();
  await itemCard('Only item').click();
  await expect(itemHeading('Only item')).toBeVisible();
  await expect(button('Elemento anterior')).toHaveCount(0);
  await expect(button('Elemento siguiente')).toHaveCount(0);
});
