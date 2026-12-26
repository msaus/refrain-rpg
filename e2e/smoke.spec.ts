import { test, expect, type Page } from '@playwright/test';

async function startGame(page: Page) {
  await page.goto('/');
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

test('opening scene advances when its next control is activated', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__gameDebug?.().runtimeReady ?? false), { timeout: 75000 }).toBe(true);
  await expect(page.locator('#opening-progress')).toHaveText('1 / 6');
  await page.locator('#opening-next').click();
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
  const up = page.locator('[data-dir="up"]');
  await expect(up).toBeVisible();
  // Dispatch a deterministic pointer sequence directly to the control. The
  // game uses Pointer Events + pointer capture; desktop mouse hit-testing over
  // the mobile-sized overlay is unreliable in headless Chromium with WebGL.
  await up.dispatchEvent('pointerdown', {
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    buttons: 1,
    isPrimary: true,
  });
  try {
    await expect.poll(() => page.evaluate(() => window.__gameDebug!().heldDirections), { timeout: 5000 }).toContain('up');
    await expect.poll(() => page.evaluate(() => window.__gameDebug!().z), { timeout: 5000 }).toBeLessThan(before);
  } finally {
    await up.dispatchEvent('pointerup', {
      pointerId: 1,
      pointerType: 'mouse',
      button: 0,
      buttons: 0,
      isPrimary: true,
    });
  }
});
test('game scene stays free of uncaught runtime errors', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(`${error.message}\n${error.stack ?? 'No stack available'}`));
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(1200);
  expect(pageErrors).toEqual([]);
});

test('mobile dialogue stays above the action controls', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 390, height: 667 }]) {
    await page.setViewportSize(viewport);
    await startGame(page);
    await page.evaluate(() => {
      const dialogue = document.getElementById('dialogue');
      if (!dialogue) throw new Error('Dialogue panel is missing');
      dialogue.hidden = false;
    });
    const dialogue = await page.locator('#dialogue').boundingBox();
    const actions = await page.locator('.actions').boundingBox();
    expect(dialogue).not.toBeNull();
    expect(actions).not.toBeNull();
    expect(dialogue!.y + dialogue!.height).toBeLessThanOrEqual(actions!.y - 1);
  }
});

test('bundled NPC GLB assets load without an R2 bucket', async ({ page }) => {
  const failedAssets: string[] = [];
  page.on('response', (response) => {
    if (response.url().includes('/assets/characters/') && response.status() >= 400) {
      failedAssets.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.goto('/');
  await page.waitForTimeout(1600);
  expect(failedAssets).toEqual([]);
});

test('all seven optimized party GLBs serve their expected rigs and animation clips', async ({ request }) => {
  const humanoids = ['leon', 'seria', 'rize', 'gran', 'asha', 'zelevan'];
  const characters = [...humanoids, 'gear'];
  for (const id of characters) {
    const response = await request.get(`/assets/characters/${id}.glb`);
    expect(response.status(), `${id}.glb should be served`).toBe(200);
    const bytes = await response.body();
    expect(bytes.subarray(0, 4).toString('ascii'), id).toBe('glTF');
    expect(bytes.length, `${id}.glb should stay below 10 MiB`).toBeLessThan(10 * 1024 * 1024);
    const jsonLength = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim());
    expect(gltf.meshes?.length, `${id} should contain renderable meshes`).toBeGreaterThan(0);
    expect(gltf.extensionsUsed, `${id} should use Meshopt compression`).toContain('EXT_meshopt_compression');
    expect(gltf.extensionsUsed, `${id} should use Basis texture compression`).toContain('KHR_texture_basisu');
    if (id === 'gear') {
      expect(gltf.skins?.length ?? 0).toBe(0);
      expect(gltf.animations?.length ?? 0).toBe(0);
    } else {
      expect(gltf.skins?.length, `${id} should contain a humanoid rig`).toBeGreaterThan(0);
      expect(gltf.animations?.map((animation: { name: string }) => animation.name)).toEqual([
        'Idle', 'Walk', 'Run', 'Attack', 'Damage', 'Victory'
      ]);
    }
  }
});

test('game loads the bundled Leon GLB and Basis transcoder at runtime', async ({ page }) => {
  const observedAssets = new Map<string, number>();
  const assetFailures: string[] = [];
  page.on('response', (response) => {
    const url = new URL(response.url());
    const path = url.pathname;
    if (
      path.endsWith('/assets/characters/leon.glb')
      || path.endsWith('/basis/basis_transcoder.js')
      || path.endsWith('/basis/basis_transcoder.wasm')
    ) {
      observedAssets.set(path, response.status());
      if (response.status() >= 400) assetFailures.push(`${response.status()} ${path}`);
    }
  });

  await startGame(page);
  // Asset loading can finish before startGame resolves; poll the recorded
  // responses instead of registering waitForResponse after the event.
  await expect.poll(() => observedAssets.get('/assets/characters/leon.glb'), { timeout: 15000 }).toBe(200);
  await expect.poll(() => observedAssets.get('/basis/basis_transcoder.js'), { timeout: 15000 }).toBe(200);
  expect(assetFailures).toEqual([]);
});

test('visible party members load their bundled character models and animation controllers', async ({ page }) => {
  const assetResponses = new Map<string, number>();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith('/assets/characters/')) assetResponses.set(path, response.status());
  });

  await startGame(page);
  await page.evaluate(() => localStorage.setItem('refrain-ch1', JSON.stringify({
    x: 0, z: 8, hp: 100, mp: 30, memory: 4, chapterStage: 5, dialogueOpen: false
  })));
  await page.locator('#load').click();

  const visiblePartyIds = ['leon', 'rize', 'gran'];
  await expect.poll(() => page.evaluate(() => {
    const debug = window.__gameDebug!() as ReturnType<NonNullable<typeof window.__gameDebug>> & {
      characterAssets: Array<{ id: string; visible: boolean; loading: boolean; loaded: boolean; failed: boolean }>;
    };
    return debug.characterAssets
      .filter((character) => ['leon', 'rize', 'gran'].includes(character.id) && character.visible)
      .filter((character) => character.loaded).map((character) => character.id).sort();
  }), { timeout: 30000 }).toEqual(visiblePartyIds.sort());

  for (const id of visiblePartyIds) {
    await expect.poll(() => assetResponses.get(`/assets/characters/${id}.glb`), { timeout: 15000 }).toBe(200);
  }
  const failures = await page.evaluate(() => {
    const debug = window.__gameDebug!() as ReturnType<NonNullable<typeof window.__gameDebug>> & {
      characterAssets: Array<{ id: string; visible: boolean; loading: boolean; loaded: boolean; failed: boolean }>;
    };
    return debug.characterAssets.filter((character) => character.visible && character.failed).map((character) => character.id);
  });
  expect(failures).toEqual([]);
});

test('mobile camera zoom controls remain visible and functional', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startGame(page);

  const zoomControls = page.locator('.zoom-controls');
  const zoomIn = page.locator('#zoom-in');
  const zoomOut = page.locator('#zoom-out');
  const readout = page.locator('#zoom-level');

  await expect(zoomControls).toBeVisible();
  await expect(zoomIn).toBeVisible();
  await expect(zoomOut).toBeVisible();
  await expect(readout).toHaveText('100%');

  await zoomIn.click();
  await expect(readout).toHaveText('88%');

  await zoomOut.click();
  await expect(readout).toHaveText('100%');
});

test('Chapter 1 time ring enters the Queen\'s underground ruins', async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    localStorage.setItem('refrain-ch1', JSON.stringify({
      x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 8,
      dialogueOpen: false, mapId: 'village', ruinSeals: 0
    }));
  });
  await page.locator('#load').click();
  await page.locator('#interact').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('royal-ruins');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(9);
  await expect(page.locator('#objective')).toContainText('王妃の地下遺跡');
});
test('Chapter 2 seal sequence opens the guardian chamber and reveals the Queen’s recording', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const interactFromSave = async (save: Record<string, unknown>) => {
    // Dialogue overlays the command controls; dismiss every line before using the load action.
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const base = { x: 106, z: -7, hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'royal-ruins' };

  await interactFromSave({ ...base, chapterStage: 9, ruinSeals: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(10);

  await interactFromSave({ ...base, x: 100, z: -15, chapterStage: 10, ruinSeals: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().ruinSeals)).toBe(1);
  await interactFromSave({ ...base, x: 106, z: -19, chapterStage: 10, ruinSeals: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().ruinSeals)).toBe(2);
  await interactFromSave({ ...base, x: 112, z: -15, chapterStage: 10, ruinSeals: 2 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(11);

  await interactFromSave({ ...base, x: 106, z: -24, chapterStage: 11, ruinSeals: 3 });
  await expect(page.locator('#enemy-status')).toBeVisible();
  await expect(page.locator('#enemy-name')).toHaveText('王妃の封印守護者');
  for (let index = 0; index < 2; index += 1) await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
  await page.locator('#combo-skill').click();
  await page.locator('#combo-skill').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(12);

  await interactFromSave({ ...base, x: 106, z: -27.2, chapterStage: 12, ruinSeals: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(13);
  await expect(page.locator('#dialogue')).toBeVisible();

  await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), {
    ...base, x: 106, z: 1.5, chapterStage: 13, ruinSeals: 3
  });
  await page.locator('#load').click();
  await expect.poll(() => page.evaluate(() => {
    const state = window.__gameDebug!();
    return { mapId: state.mapId, chapterStage: state.chapterStage, x: state.x, z: state.z, dialogueOpen: state.dialogueOpen, battleActive: state.battleActive };
  })).toEqual({ mapId: 'royal-ruins', chapterStage: 13, x: 106, z: 1.5, dialogueOpen: false, battleActive: false });
  await expect(page.locator('#dialogue')).toBeHidden();
  await page.locator('#interact').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect(page.locator('#objective')).toContainText('第2章クリア');
});
