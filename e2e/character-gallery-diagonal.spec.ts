import { expect, test } from '@playwright/test';

test('character gallery exposes and selects both three-quarter inspection views @chromium-03 @webkit-03', async ({ page }) => {
  await page.goto('/');
  await expect.poll(
    () => page.evaluate(() => window.__gameDebug?.().runtimeReady ?? false),
    { timeout: 75_000 }
  ).toBe(true);

  await page.evaluate(() => {
    const opening = document.getElementById('opening');
    const hud = document.getElementById('hud');
    if (!opening || !hud) throw new Error('Game shell is missing');
    opening.hidden = true;
    hud.hidden = false;
  });

  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();

  const frontRight = page.locator('#character-gallery-view-front-right');
  const frontLeft = page.locator('#character-gallery-view-front-left');
  await expect(frontRight).toBeVisible();
  await expect(frontLeft).toBeVisible();

  await frontRight.click();
  await expect(frontRight).toHaveAttribute('aria-pressed', 'true');
  await expect(frontLeft).toHaveAttribute('aria-pressed', 'false');

  await frontLeft.click();
  await expect(frontLeft).toHaveAttribute('aria-pressed', 'true');
  await expect(frontRight).toHaveAttribute('aria-pressed', 'false');
});
