import { test, expect, type Page, type TestInfo } from '@playwright/test';

async function startGame(page: Page, path = '/') {
  await page.goto(path);
  await expect.poll(() => page.evaluate(() => window.__gameDebug?.().runtimeReady ?? false), { timeout: 75000 }).toBe(true);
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

test('terrain shadow benchmark records 30 distinct WebKit frames for the selected caster mode', { tag: ['@terrain-shadow-benchmark'] }, async ({ page }, testInfo) => {
  test.skip(process.env.TERRAIN_SHADOW_BENCHMARK !== '1', 'manual benchmark only');
  test.setTimeout(300_000);
  const expectedValue = process.env.TERRAIN_SHADOW_EXPECTED_CAST_SHADOW;
  if (expectedValue !== 'true' && expectedValue !== 'false') throw new Error('Expected caster flag must be true or false');
  const outputPath = process.env.TERRAIN_SHADOW_OUTPUT_PATH;
  if (!outputPath) throw new Error('TERRAIN_SHADOW_OUTPUT_PATH is required');
  const expectedCastShadow = expectedValue === 'true';
  await startGame(page, '/?diagnostic-dpr=1');
  await page.evaluate(async () => window.__gameDebug!().requestAllPartyAssets());
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().characterAssets.every(asset => asset.loaded)), {
    timeout: 120_000
  }).toBe(true);
  await page.waitForTimeout(2_000);

  let previousFrame = await page.evaluate(() => window.__gameDebug!().frameDiagnostics.frameIndex);
  const samples = [];
  while (samples.length < 30) {
    await expect.poll(() => page.evaluate(() => window.__gameDebug!().frameDiagnostics.frameIndex), {
      timeout: 20_000, intervals: [100, 250, 500, 1000]
    }).toBeGreaterThan(previousFrame);
    const sample = await page.evaluate(() => {
      const debug = window.__gameDebug!();
      return {
        frameIndex: debug.frameDiagnostics.frameIndex,
        lastInterval: debug.frameDiagnostics.lastInterval,
        renderDuration: debug.frameDiagnostics.renderDuration,
        callbackDuration: debug.frameDiagnostics.callbackDuration,
        movementUpdateDuration: debug.frameDiagnostics.movementUpdateDuration,
        rendererInfo: debug.rendererInfo,
        groundShadow: debug.groundShadow
      };
    });
    if (sample.frameIndex <= previousFrame) continue;
    expect(sample.groundShadow.castShadow).toBe(expectedCastShadow);
    expect(sample.groundShadow.receiveShadow).toBe(true);
    const values = [
      sample.lastInterval, sample.renderDuration, sample.callbackDuration,
      sample.movementUpdateDuration, sample.rendererInfo.render.calls,
      sample.rendererInfo.render.triangles, sample.rendererInfo.render.points,
      sample.rendererInfo.render.lines, sample.rendererInfo.memory.geometries,
      sample.rendererInfo.memory.textures
    ];
    expect(values.every(value => Number.isFinite(value) && value >= 0)).toBe(true);
    samples.push({
      frameIndex: sample.frameIndex,
      lastInterval: sample.lastInterval,
      renderDuration: sample.renderDuration,
      callbackDuration: sample.callbackDuration,
      movementUpdateDuration: sample.movementUpdateDuration,
      rendererInfo: sample.rendererInfo
    });
    previousFrame = sample.frameIndex;
  }
  const result = {
    mode: expectedCastShadow ? 'caster-on' : 'caster-off',
    repetition: Number(process.env.TERRAIN_SHADOW_REPETITION ?? 0),
    expectedCastShadow, receiveShadow: true,
    commitSha: process.env.TERRAIN_SHADOW_COMMIT_SHA ?? null,
    url: page.url(), userAgent: await page.evaluate(() => navigator.userAgent),
    viewport: page.viewportSize(), sampleCount: samples.length, samples
  };
  const { writeFile } = await import('node:fs/promises');
  await writeFile(outputPath, JSON.stringify(result, null, 2) + '\n', 'utf8');
  const screenshotPath = outputPath.replace(/\.json$/, '.png');
  await page.screenshot({ path: screenshotPath, fullPage: true, animations: 'disabled', timeout: 30_000 });
  await testInfo.attach('terrain-shadow-measurements', { path: outputPath, contentType: 'application/json' });
  await testInfo.attach('terrain-shadow-scene', { path: screenshotPath, contentType: 'image/png' });
  console.log('TERRAIN_SHADOW_BENCHMARK=' + JSON.stringify({
    mode: result.mode, repetition: result.repetition, sampleCount: result.sampleCount
  }));
});
