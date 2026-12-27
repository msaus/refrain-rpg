test('gallery camera controls are enabled only while the gallery is open', async ({ page }) => {
  await startGame(page);
  const debug = () => page.evaluate(() =>
    window.__gameDebug!() as unknown as Record<string, unknown>
  );
  expect((await debug())['galleryCameraControlsEnabled']).toBe(false);

  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();
  // Loading several GLBs can temporarily saturate Chromium's main thread.
  // Keep polling the real camera-controls state, but allow that work to settle.
  await expect.poll(
    async () => (await debug())['galleryCameraControlsEnabled'],
    { timeout: 15_000 }
  ).toBe(true);

  await page.locator('#character-gallery-close').click();
  await expect(page.locator('#character-gallery')).toBeHidden();
  await expect.poll(
    async () => (await debug())['galleryCameraControlsEnabled'],
    { timeout: 15_000 }
  ).toBe(false);
});