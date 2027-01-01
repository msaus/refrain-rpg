import { expect, test } from '@playwright/test';

test('character gallery exposes and selects both three-quarter inspection views', { tag: ['@chromium-03', '@webkit-03'] }, async ({ page }) => {
  await page.goto('/');
  await expect.poll(
    () => page.evaluate(() => window.__gameDebug?.().runtimeReady ?? false),
    { timeout: 75_000 }
  ).toBe(true);

  // Match the shared smoke-test startGame helper: skip only the timed cinematic,
  // whose progression is covered by its own E2E test.
  await page.evaluate(() => {
    const opening = document.getElementById('opening');
    const hud = document.getElementById('hud');
    if (!opening || !hud) throw new Error('Game shell is missing');
    opening.hidden = true;
    hud.hidden = false;
  });

  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();

  const cardinalViews = ['front', 'right', 'back', 'left'];
  for (const view of cardinalViews) {
    await expect(page.locator(`#character-gallery-view-${view}`)).toBeVisible();
  }

  const frontRight = page.locator('#character-gallery-view-front-right');
  const frontLeft = page.locator('#character-gallery-view-front-left');
  await expect(frontRight).toBeVisible();
  await expect(frontLeft).toBeVisible();

  const cameraAzimuth = async () => page.evaluate(() => {
    const pose = window.__gameDebug!().galleryCameraPose;
    return Math.atan2(
      pose.position.x - pose.target.x,
      pose.position.z - pose.target.z
    );
  });

  await frontRight.click();
  await expect(frontRight).toHaveAttribute('aria-pressed', 'true');
  await expect(frontLeft).toHaveAttribute('aria-pressed', 'false');
  for (const view of cardinalViews) {
    await expect(page.locator(`#character-gallery-view-${view}`)).toHaveAttribute('aria-pressed', 'false');
  }
  await page.evaluate(() => window.__gameDebug!().waitForGalleryCameraTransition());
  const rightAzimuth = await cameraAzimuth();
  expect(rightAzimuth).toBeCloseTo(Math.PI / 4, 1);

  await frontLeft.click();
  await expect(frontLeft).toHaveAttribute('aria-pressed', 'true');
  await expect(frontRight).toHaveAttribute('aria-pressed', 'false');
  for (const view of cardinalViews) {
    await expect(page.locator(`#character-gallery-view-${view}`)).toHaveAttribute('aria-pressed', 'false');
  }
  await page.evaluate(() => window.__gameDebug!().waitForGalleryCameraTransition());
  const leftAzimuth = await cameraAzimuth();
  expect(leftAzimuth).toBeCloseTo(-Math.PI / 4, 1);
  expect(Math.abs(rightAzimuth - leftAzimuth)).toBeGreaterThan(1);
});
