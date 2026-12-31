// Takes the pictures for the README with the real map. Runs only when asked.
import { test } from '@playwright/test';

test.skip(!process.env.PICTURES, 'set PICTURES=1');

for (const scheme of ['light', 'dark']) {
  test(`pictures, ${scheme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await page.getByRole('button', { name: 'Show me some examples' }).click();
    await page.locator('.head').first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `shots/${info.project.name}_${scheme}_list.jpg`, quality: 82, type: 'jpeg' });
    await page.getByRole('button', { name: 'Report a hazard' }).click();
    await page.getByRole('radio', { name: 'Pothole' }).check();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `shots/${info.project.name}_${scheme}_form.jpg`, quality: 82, type: 'jpeg', fullPage: info.project.name === 'phone' });
  });
}

test('the page from 2019', async ({ page }) => {
  await page.goto('/2019/index.html');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `shots/2019_${test.info().project.name}.jpg`, quality: 82, type: 'jpeg' });
});
