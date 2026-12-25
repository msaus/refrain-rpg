import { test, expect, type Page } from '@playwright/test';

async function startGame(page: Page) {
  await page.goto('/');
  for (let index = 0; index < 6; index += 1) {
    await page.locator('#opening-next').dispatchEvent('click');
  }
  await expect(page.locator('#opening')).toBeHidden();
  await expect(page.locator('#dialogue')).toBeVisible();
  for (let index = 0; index < 3; index += 1) {
    await page.locator('#dialogue-next').dispatchEvent('click');
  }
  await expect(page.locator('#dialogue')).toBeHidden();
  await expect(page.locator('#hud')).toBeVisible();
}

test('game boots and shows the mobile controls after the opening scene', async ({ page }) => {
  await startGame(page);
  await expect(page.locator('[data-dir="up"]')).toBeVisible();
  await expect(page.locator('#objective')).toContainText('村長');
  await expect(page.locator('canvas')).toBeVisible();
});

test('holding the up direction moves the player north', async ({ page }) => {
  await startGame(page);
  const before = await page.evaluate(() => window.__gameDebug!().z);
  const button = page.locator('[data-dir="up"]');
  const bounds = await button.boundingBox();
  if (!bounds) throw new Error('Up control has no visible bounds');
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(350);
  await page.mouse.up();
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
