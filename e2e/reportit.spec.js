import { test, expect } from '@playwright/test';
import { Buffer } from 'node:buffer';

const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const here = { latitude: 32.0775, longitude: 34.7745, accuracy: 5 };

test.beforeEach(async ({ page }) => {
  // The tests never load the public map, and nothing else may leave the page.
  const outside = [];
  page.outside = outside;
  await page.route(/^https?:\/\/(?!localhost)/, (route) => {
    const url = route.request().url();
    if (url.startsWith('https://tile.openstreetmap.org/')) return route.fulfill({ contentType: 'image/png', body: tile });
    outside.push(url);
    return route.abort();
  });
  page.on('pageerror', (error) => outside.push(`page error: ${error.message}`));
  page.on('console', (message) => message.type() === 'error' && outside.push(`console: ${message.text()}`));
  await page.goto('/');
});

test.afterEach(async ({ page }) => expect(page.outside).toEqual([]));

async function report(page, kind, text) {
  await page.getByRole('button', { name: 'Report a hazard' }).click();
  await page.getByRole('radio', { name: kind }).check();
  if (text) await page.getByLabel(/Anything that helps/).fill(text);
  await page.getByRole('button', { name: 'Save report' }).click();
}

test('a report is saved, shown on the map and still there after a reload', async ({ page }) => {
  await report(page, 'Water leak', 'By the gate');
  await expect(page.getByRole('status')).toContainText('Saved on this device');
  await page.reload();
  await expect(page.getByText('By the gate')).toBeVisible();
  await expect(page.locator('.leaflet-marker-icon.kind-leak')).toHaveCount(1);
  await expect(page.locator('#count')).toHaveText('1 open, 0 fixed');
});

test('the form says what is missing and puts you there', async ({ page }) => {
  await page.getByRole('button', { name: 'Report a hazard' }).click();
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByText('Choose what is wrong.')).toBeVisible();
  await expect(page.locator('input[value=pothole]')).toBeFocused();
  await page.getByRole('radio', { name: 'Something else' }).check();
  await page.getByRole('button', { name: 'Save report' }).click();
  await expect(page.getByLabel(/Anything that helps/)).toBeFocused();
});

test('the second person is told, and counted instead of doubled', async ({ page }) => {
  await report(page, 'Pothole', 'In the bike lane');
  await report(page, 'Pothole');
  await expect(page.getByRole('dialog')).toContainText('A pothole was reported');
  await page.getByRole('button', { name: 'Yes, the same' }).click();
  await expect(page.locator('.report')).toHaveCount(1);
  await expect(page.locator('.when')).toContainText('seen twice');
  await report(page, 'Pothole');
  await page.getByRole('button', { name: 'No, another one' }).click();
  await expect(page.locator('.report')).toHaveCount(2);
});

test('leaving the question with Escape keeps the form as it was', async ({ page }) => {
  await report(page, 'Pothole');
  await report(page, 'Pothole', 'Half written');
  await page.keyboard.press('Escape');
  await expect(page.getByLabel(/Anything that helps/)).toHaveValue('Half written');
  await expect(page.locator('.report')).toHaveCount(1);
});

test('a photo is made smaller and loses what was hidden in it', async ({ page }) => {
  const big = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 2400, height: 1200 });
    const paint = canvas.getContext('2d');
    paint.fillStyle = '#456';
    paint.fillRect(0, 0, 2400, 1200);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  });
  const plain = Buffer.from(big, 'base64');
  const secret = Buffer.from('Exif\0\0SECRET-PLACE');
  const segment = Buffer.concat([Buffer.from([0xff, 0xe1, 0, secret.length + 2]), secret]);
  const withPlace = Buffer.concat([plain.subarray(0, 2), segment, plain.subarray(2)]);
  await page.getByRole('button', { name: 'Report a hazard' }).click();
  await page.getByRole('radio', { name: 'Pothole' }).check();
  await page.locator('#photo').setInputFiles({ name: 'street.jpg', mimeType: 'image/jpeg', buffer: withPlace });
  await expect(page.getByAltText('Your photo')).toBeVisible();
  await page.getByRole('button', { name: 'Save report' }).click();
  const image = page.getByAltText('Photo of the pothole');
  await expect(image).toBeVisible();
  expect(await image.evaluate((e) => e.decode().then(() => [e.naturalWidth, e.naturalHeight]))).toEqual([800, 400]);
  const saved = Buffer.from((await image.getAttribute('src')).split(',')[1], 'base64');
  expect(withPlace.includes('SECRET-PLACE')).toBe(true);
  expect(saved.includes('SECRET-PLACE')).toBe(false);
});

test('a file that is no picture is refused in words', async ({ page }) => {
  await page.getByRole('button', { name: 'Report a hazard' }).click();
  await page.locator('#photo').setInputFiles({ name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('hello') });
  await expect(page.getByText('That file isn’t a picture')).toBeVisible();
});

test('words from a report are shown as words, never run', async ({ page }) => {
  await report(page, 'Something else', '<img src=x onerror="window.hacked=1"><b>bold</b>');
  await expect(page.getByText('<b>bold</b>')).toBeVisible();
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
});

test('refusing the location leaves you where you were, with a way on', async ({ page, context }) => {
  await context.clearPermissions();
  await page.getByRole('button', { name: 'Report a hazard' }).click();
  const before = await page.locator('#place').textContent();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText('Drag the pin instead.')).toBeVisible();
  await expect(page.locator('#place')).toHaveText(before);
});

test('my location moves the pin there', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ ...here, latitude: 32.1, longitude: 34.8 });
  await page.getByRole('button', { name: 'Report a hazard' }).click();
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.locator('#place')).toHaveText('32.10000, 34.80000');
});

test('fixing and deleting work from the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'Show me some examples' }).press('Enter');
  await expect(page.locator('.report')).toHaveCount(5);
  await page.locator('.head').first().press('Enter');
  await page.getByRole('button', { name: 'Mark as fixed' }).press('Enter');
  await expect(page.locator('#count')).toHaveText('3 open, 2 fixed');
  await page.getByRole('button', { name: 'Delete' }).press('Enter');
  await expect(page.locator('.report')).toHaveCount(4);
});

test('nothing is wider than the screen', async ({ page }) => {
  await report(page, 'Something else', 'x'.repeat(280));
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);
});
