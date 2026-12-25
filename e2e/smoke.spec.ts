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
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(900);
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

test('optimized Leon GLB serves the rig and all five compressed animation clips', async ({ request }) => {
  const response = await request.get('/assets/characters/leon.glb');
  expect(response.status()).toBe(200);
  const bytes = await response.body();
  expect(bytes.subarray(0, 4).toString('ascii')).toBe('glTF');
  expect(bytes.length).toBeLessThan(10 * 1024 * 1024);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).trim());
  expect(gltf.skins?.length).toBeGreaterThan(0);
  expect(gltf.extensionsUsed).toContain('EXT_meshopt_compression');
  expect(gltf.extensionsUsed).toContain('KHR_texture_basisu');
  expect(gltf.animations?.map((animation: { name: string }) => animation.name)).toEqual([
    'Idle', 'Walk', 'Attack', 'Damage', 'Victory'
  ]);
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

  await interactFromSave({ ...base, x: 106, z: 1.5, chapterStage: 13, ruinSeals: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect(page.locator('#objective')).toContainText('第2章クリア');
});
test('Chapter 3 recruits Asha, restores the primitive spring, and returns to the village', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const dismissDialogue = async () => {
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
  };
  const interactFromSave = async (save: Record<string, unknown>) => {
    await dismissDialogue();
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const village = { x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 14, dialogueOpen: false, mapId: 'village', ruinSeals: 3, waterRunes: 0 };
  await interactFromSave(village);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('primitive');

  const primitive = { hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'primitive', ruinSeals: 3 };
  await interactFromSave({ ...primitive, x: 206, z: -3, chapterStage: 14, waterRunes: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(15);
  await interactFromSave({ ...primitive, x: 200, z: -9, chapterStage: 15, waterRunes: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(16);

  await interactFromSave({ ...primitive, x: 198, z: -16, chapterStage: 16, waterRunes: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().waterRunes)).toBe(1);
  await interactFromSave({ ...primitive, x: 211, z: -13, chapterStage: 16, waterRunes: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().waterRunes)).toBe(3);
  await interactFromSave({ ...primitive, x: 218, z: -24, chapterStage: 16, waterRunes: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(17);

  await interactFromSave({ ...primitive, x: 212, z: -25, chapterStage: 17, waterRunes: 7 });
  await expect(page.locator('#enemy-name')).toHaveText('枯れ泉の守護獣');
  await dismissDialogue();
  await page.locator('#combo-skill').click();
  await page.locator('#combo-skill').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(18);

  await interactFromSave({ ...primitive, x: 212, z: -30, chapterStage: 18, waterRunes: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(19);
  await interactFromSave({ ...primitive, x: 206, z: 14, chapterStage: 19, waterRunes: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(20);
  await expect(page.locator('#objective')).toContainText('第3章クリア');
});
test('Chapter 4 returns Rize to the civilization archive and recovers the time-gate record', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const dismissDialogue = async () => {
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
  };
  const interactFromSave = async (save: Record<string, unknown>) => {
    await dismissDialogue();
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const village = { x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 20, dialogueOpen: false, mapId: 'village', ruinSeals: 3, waterRunes: 7, archiveData: 0 };
  await interactFromSave(village);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('civilization');

  const city = { hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'civilization', ruinSeals: 3, waterRunes: 7 };
  await interactFromSave({ ...city, x: 316, z: -3, chapterStage: 21, archiveData: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(22);
  await interactFromSave({ ...city, x: 308, z: -9, chapterStage: 22, archiveData: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(23);

  await interactFromSave({ ...city, x: 302, z: -17, chapterStage: 24, archiveData: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().archiveData)).toBe(1);
  await interactFromSave({ ...city, x: 324, z: -15, chapterStage: 24, archiveData: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().archiveData)).toBe(3);
  await interactFromSave({ ...city, x: 316, z: -22, chapterStage: 24, archiveData: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(25);

  await interactFromSave({ ...city, x: 316, z: -26, chapterStage: 25, archiveData: 7 });
  await expect(page.locator('#enemy-name')).toHaveText('古代記録の守護機');
  await expect(page.locator('#rize-skill')).toBeVisible();
  await dismissDialogue();
  await page.locator('#rize-skill').click();
  await page.locator('#rize-skill').click();
  await page.locator('#combo-skill').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(26);

  await interactFromSave({ ...city, x: 316, z: -31, chapterStage: 26, archiveData: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(27);
  await interactFromSave({ ...city, x: 316, z: 14, chapterStage: 27, archiveData: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(28);
  await expect(page.locator('#objective')).toContainText('第4章クリア');
});
test('Chapter 5 recruits Gear, restores the ruined generator, and returns to the village', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const dismissDialogue = async () => {
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
  };
  const interactFromSave = async (save: Record<string, unknown>) => {
    await dismissDialogue();
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const village = { x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 28, dialogueOpen: false, mapId: 'village', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 0 };
  await interactFromSave(village);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('collapsed');

  const future = { hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'collapsed', ruinSeals: 3, waterRunes: 7, archiveData: 7 };
  await interactFromSave({ ...future, x: 416, z: -3, chapterStage: 29, powerCells: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(30);
  await interactFromSave({ ...future, x: 408, z: -9, chapterStage: 30, powerCells: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(31);

  await interactFromSave({ ...future, x: 400, z: -17, chapterStage: 32, powerCells: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().powerCells)).toBe(1);
  await interactFromSave({ ...future, x: 414, z: -15, chapterStage: 32, powerCells: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().powerCells)).toBe(3);
  await interactFromSave({ ...future, x: 422, z: -24, chapterStage: 32, powerCells: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(33);

  await interactFromSave({ ...future, x: 414, z: -26, hp: 60, chapterStage: 33, powerCells: 7 });
  await expect(page.locator('#enemy-name')).toHaveText('暴走制御兵器');
  await expect(page.locator('#gear-skill')).toBeVisible();
  await dismissDialogue();
  await page.locator('#gear-skill').click();
  await expect(page.locator('#hp')).toHaveText('72');
  await page.locator('#combo-skill').click();
  await page.locator('#battle-action').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(34);

  await interactFromSave({ ...future, x: 414, z: -31, chapterStage: 34, powerCells: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(35);
  await interactFromSave({ ...future, x: 414, z: 14, chapterStage: 35, powerCells: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(36);
  await expect(page.locator('#objective')).toContainText('第5章クリア');
});
test('Chapter 6 recruits Zelevan and stabilizes the time rift with Time Bind', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const dismissDialogue = async () => {
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
  };
  const interactFromSave = async (save: Record<string, unknown>) => {
    await dismissDialogue();
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const village = { x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 36, dialogueOpen: false, mapId: 'village', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7, riftAnchors: 0 };
  await interactFromSave(village);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('time-rift');

  const rift = { hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'time-rift', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7 };
  await interactFromSave({ ...rift, x: 516, z: -3, chapterStage: 37, riftAnchors: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(38);
  await interactFromSave({ ...rift, x: 508, z: -9, chapterStage: 38, riftAnchors: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(39);

  await interactFromSave({ ...rift, x: 500, z: -17, chapterStage: 40, riftAnchors: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().riftAnchors)).toBe(1);
  await interactFromSave({ ...rift, x: 514, z: -13, chapterStage: 40, riftAnchors: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().riftAnchors)).toBe(3);
  await interactFromSave({ ...rift, x: 526, z: -24, chapterStage: 40, riftAnchors: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(41);

  await interactFromSave({ ...rift, x: 516, z: -26, chapterStage: 41, riftAnchors: 7 });
  await expect(page.locator('#enemy-name')).toHaveText('時空の番人');
  await expect(page.locator('#zelevan-skill')).toBeVisible();
  await dismissDialogue();
  await page.locator('#zelevan-skill').click();
  await expect(page.locator('#hp')).toHaveText('100');
  await page.locator('#zelevan-skill').click();
  await page.locator('#battle-action').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(42);

  await interactFromSave({ ...rift, x: 516, z: -31, chapterStage: 42, riftAnchors: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(43);
  await interactFromSave({ ...rift, x: 516, z: 14, chapterStage: 43, riftAnchors: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(44);
  await expect(page.locator('#objective')).toContainText('第6章クリア');
});
test('Chapter 7 restores ORA memory and reveals the Conductor in the ultra-future city', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const dismissDialogue = async () => {
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
  };
  const interactFromSave = async (save: Record<string, unknown>) => {
    await dismissDialogue();
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const village = { x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 44, dialogueOpen: false, mapId: 'village', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7, riftAnchors: 7, futureData: 0 };
  await interactFromSave(village);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('ultra-future');

  const future = { hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'ultra-future', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7, riftAnchors: 7 };
  await interactFromSave({ ...future, x: 616, z: -3, chapterStage: 45, futureData: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(46);

  await interactFromSave({ ...future, x: 600, z: -16, chapterStage: 47, futureData: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().futureData)).toBe(1);
  await interactFromSave({ ...future, x: 616, z: -20, chapterStage: 47, futureData: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().futureData)).toBe(3);
  await interactFromSave({ ...future, x: 628, z: -25, chapterStage: 47, futureData: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(48);

  await interactFromSave({ ...future, x: 616, z: -26, chapterStage: 48, futureData: 7 });
  await expect(page.locator('#enemy-name')).toHaveText('軌道センチネル');
  await expect(page.locator('#rize-skill')).toBeVisible();
  await dismissDialogue();
  await page.locator('#rize-skill').click();
  await page.locator('#combo-skill').click();
  await page.locator('#battle-action').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(49);

  await interactFromSave({ ...future, x: 616, z: -31, chapterStage: 49, futureData: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(50);
  await interactFromSave({ ...future, x: 616, z: -3, chapterStage: 50, futureData: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(51);
  await interactFromSave({ ...future, x: 616, z: 14, chapterStage: 51, futureData: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(52);
  await expect(page.locator('#objective')).toContainText('第7章クリア');
});
test('Chapter 8 reveals the Queen memory and the origin of Celia’s pendant', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const dismissDialogue = async () => {
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
  };
  const interactFromSave = async (save: Record<string, unknown>) => {
    await dismissDialogue();
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const village = { x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 52, dialogueOpen: false, mapId: 'village', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7, riftAnchors: 7, futureData: 7, queenSeals: 0 };
  await interactFromSave(village);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('queen-era');

  const palace = { hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'queen-era', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7, riftAnchors: 7, futureData: 7 };
  await interactFromSave({ ...palace, x: 716, z: -3, chapterStage: 53, queenSeals: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(54);
  await interactFromSave({ ...palace, x: 708, z: -9, chapterStage: 54, queenSeals: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(55);
  await interactFromSave({ ...palace, x: 708, z: -9, chapterStage: 55, queenSeals: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(56);

  await interactFromSave({ ...palace, x: 700, z: -17, chapterStage: 56, queenSeals: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().queenSeals)).toBe(1);
  await interactFromSave({ ...palace, x: 714, z: -14, chapterStage: 56, queenSeals: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().queenSeals)).toBe(3);
  await interactFromSave({ ...palace, x: 728, z: -24, chapterStage: 56, queenSeals: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(57);

  await interactFromSave({ ...palace, x: 716, z: -26, chapterStage: 57, queenSeals: 7 });
  await expect(page.locator('#enemy-name')).toHaveText('誓約の守護者');
  await dismissDialogue();
  await page.locator('#combo-skill').click();
  await page.locator('#combo-skill').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(58);

  await interactFromSave({ ...palace, x: 716, z: -31, chapterStage: 58, queenSeals: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(59);
  await interactFromSave({ ...palace, x: 716, z: 14, chapterStage: 59, queenSeals: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(60);
  await expect(page.locator('#objective')).toContainText('第8章クリア');
});
test('Chapter 9 resolves Celia’s memory and defeats the Conductor Herald', async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);
  const dismissDialogue = async () => {
    for (let index = 0; index < 8 && await page.locator('#dialogue').isVisible(); index += 1) {
      await page.evaluate(() => document.querySelector<HTMLButtonElement>('#dialogue-next')?.click());
    }
  };
  const interactFromSave = async (save: Record<string, unknown>) => {
    await dismissDialogue();
    await page.evaluate((value) => localStorage.setItem('refrain-ch1', JSON.stringify(value)), save);
    await page.locator('#load').click();
    await page.locator('#interact').click();
  };
  const village = { x: 0, z: -29, hp: 100, mp: 30, memory: 4, chapterStage: 60, dialogueOpen: false, mapId: 'village', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7, riftAnchors: 7, futureData: 7, queenSeals: 7, convergenceFragments: 0 };
  await interactFromSave(village);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('convergence');

  const realm = { hp: 100, mp: 30, memory: 4, dialogueOpen: false, mapId: 'convergence', ruinSeals: 3, waterRunes: 7, archiveData: 7, powerCells: 7, riftAnchors: 7, futureData: 7, queenSeals: 7 };
  await interactFromSave({ ...realm, x: 808, z: -9, chapterStage: 61, convergenceFragments: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(62);
  await interactFromSave({ ...realm, x: 808, z: -9, chapterStage: 62, convergenceFragments: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(63);

  await interactFromSave({ ...realm, x: 800, z: -17, chapterStage: 63, convergenceFragments: 0 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().convergenceFragments)).toBe(1);
  await interactFromSave({ ...realm, x: 814, z: -14, chapterStage: 63, convergenceFragments: 1 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().convergenceFragments)).toBe(3);
  await interactFromSave({ ...realm, x: 828, z: -25, chapterStage: 63, convergenceFragments: 3 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(64);

  await interactFromSave({ ...realm, x: 816, z: -26, chapterStage: 64, convergenceFragments: 7 });
  await expect(page.locator('#enemy-name')).toHaveText('コンダクターの使徒');
  await dismissDialogue();
  await page.locator('#rize-skill').click();
  await page.locator('#combo-skill').click();
  await page.locator('#battle-action').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(65);

  await interactFromSave({ ...realm, x: 816, z: -31, chapterStage: 65, convergenceFragments: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(66);
  await interactFromSave({ ...realm, x: 808, z: -9, chapterStage: 66, convergenceFragments: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(67);
  await interactFromSave({ ...realm, x: 816, z: 14, chapterStage: 67, convergenceFragments: 7 });
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().mapId)).toBe('village');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().chapterStage)).toBe(68);
  await expect(page.locator('#objective')).toContainText('第9章クリア');
});
