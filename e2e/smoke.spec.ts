import { test, expect } from '@playwright/test';
test('game boots and shows the mobile controls', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('[data-dir="up"]')).toBeVisible();
  await expect(page.locator('#objective')).toContainText('村長');
  await expect(page.locator('canvas')).toBeVisible();
});
test('holding the up direction moves the player north', async ({ page }) => {
  await page.goto('/');
  const before = await page.evaluate(() => window.__gameDebug!().z);
  await page.locator('[data-dir="up"]').dispatchEvent('pointerdown', { pointerId: 1 });
  await page.waitForTimeout(350);
  await page.locator('[data-dir="up"]').dispatchEvent('pointerup', { pointerId: 1 });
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
