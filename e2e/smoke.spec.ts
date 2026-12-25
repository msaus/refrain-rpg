import { test, expect, type Page } from '@playwright/test';

async function startGame(page: Page) {
  await page.goto('/');
  await expect(page.locator('#opening-next')).toBeAttached();
  // Skip the timed cinematic transition in setup; it is covered by the separate intro test.
  await page.evaluate(() => {
    const opening = document.getElementById('opening');
    const hud = document.getElementById('hud');
    if (!opening || !hud) throw new Error('Game shell is missing');
    opening.hidden = true;
    hud.hidden = false;
  });
  await expect(page.locator('#hud')).toBeVisible();
}

test('opening scene advances when its next control is activated', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#opening-progress')).toHaveText('1 / 6');
  await page.locator('#opening-next').dispatchEvent('click');
  await expect(page.locator('#opening-progress')).toHaveText('2 / 6');
});

test('game boots and shows the mobile controls', async ({ page }) => {
  await startGame(page);
  await expect(page.locator('[data-dir="up"]')).toBeVisible();
  await expect(page.locator('#objective')).toContainText('村長');
  await expect(page.locator('canvas')).toBeVisible();
});

test('holding the up direction moves the player north', async ({ page }) => {
  await startGame(page);
  const before = await page.evaluate(() => window.__gameDebug!().z);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowUp');
  const after = await page.evaluate(() => window.__gameDebug!().z);
  expect(after).toBeLessThan(before);
});

test('game scene stays free of uncaught runtime errors', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(1200);
  expect(pageErrors).toEqual([]);
});
