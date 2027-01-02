import { test, expect, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { existsSync } from 'node:fs';
import { formatMovementDiagnosticLog, hasRequiredMovementTimingMarks } from '../src/game/movement-diagnostics';


async function waitForGalleryCameraToSettle(page: Page) {
  // Await CameraControls, then confirm its lightweight pose is stable for
  // consecutive rendered frames before taking one expensive projection sample.
  const result = await page.evaluate(async () => {
    await window.__gameDebug!().waitForGalleryCameraTransition();
    let previous = window.__gameDebug!().galleryCameraPose;
    let stableFrames = 0;
    for (let frame = 0; frame < 120 && stableFrames < 3; frame += 1) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const current = window.__gameDebug!().galleryCameraPose;
      const poseDelta = Math.max(
        Math.abs(current.position.x - previous.position.x),
        Math.abs(current.position.y - previous.position.y),
        Math.abs(current.position.z - previous.position.z),
        Math.abs(current.target.x - previous.target.x),
        Math.abs(current.target.y - previous.target.y),
        Math.abs(current.target.z - previous.target.z)
      );
      stableFrames = !current.controlsActive
        && current.requestId === previous.requestId
        && poseDelta < 0.0005
        ? stableFrames + 1
        : 0;
      previous = current;
    }
    if (stableFrames < 3) {
      throw new Error('Gallery camera pose did not stabilize: ' + JSON.stringify(previous));
    }
    const projection = window.__gameDebug!(true).galleryProjection;
    if (!projection) throw new Error('Gallery camera projection diagnostics are unavailable');
    return { projection, controlsActive: previous.controlsActive };
  });
  const { projection } = result;
  const requested = projection.lastRequest;
  expect(requested, 'Gallery camera request should be recorded').not.toBeNull();
  expect(result.controlsActive, JSON.stringify(projection)).toBe(false);
  const actual = [
    projection.cameraPosition.x,
    projection.cameraPosition.y,
    projection.cameraPosition.z,
    projection.cameraTarget.x,
    projection.cameraTarget.y,
    projection.cameraTarget.z
  ];
  const target = [
    requested!.position.x,
    requested!.position.y,
    requested!.position.z,
    requested!.target.x,
    requested!.target.y,
    requested!.target.z
  ];
  const maxPoseDifference = Math.max(...actual.map((value, index) => Math.abs(value - target[index])));
  expect(maxPoseDifference, JSON.stringify(projection)).toBeLessThan(0.01);
}

async function expectGalleryBoundsWithinSafeStage(page: Page) {
  await expect.poll(() => page.evaluate(() =>
    Boolean(window.__gameDebug!(true).galleryProjection)
  ), { timeout: 10_000 }).toBe(true);
  const projection = await page.evaluate(() => window.__gameDebug!(true).galleryProjection);
  if (!projection) throw new Error('Gallery camera projection diagnostics are unavailable');
  const expectedSafeArea = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const toolbar = document.querySelector<HTMLElement>('.character-gallery-toolbar');
    const panel = document.querySelector<HTMLElement>('.character-gallery-panel');
    if (!canvas || !toolbar || !panel) throw new Error('Gallery stage elements are unavailable');
    const canvasRect = canvas.getBoundingClientRect();
    const toolbarRect = toolbar.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    return {
      safeTop: Math.max(0, toolbarRect.bottom - canvasRect.top + 14),
      safeBottom: Math.max(0, canvasRect.bottom - panelRect.top + 14)
    };
  });
  expect(projection.lastFraming).not.toBeNull();
  expect(projection.lastFraming!.safeTop).toBeCloseTo(expectedSafeArea.safeTop, 1);
  expect(projection.lastFraming!.safeBottom).toBeCloseTo(expectedSafeArea.safeBottom, 1);
  const epsilon = 0.025;
  const diagnostic = JSON.stringify(projection);
  expect(projection.minX, diagnostic).toBeGreaterThanOrEqual(projection.centerX - projection.halfWidth - epsilon);
  expect(projection.maxX, diagnostic).toBeLessThanOrEqual(projection.centerX + projection.halfWidth + epsilon);
  expect(projection.minY, diagnostic).toBeGreaterThanOrEqual(projection.centerY - projection.halfHeight - epsilon);
  expect(projection.maxY, diagnostic).toBeLessThanOrEqual(projection.centerY + projection.halfHeight + epsilon);

  const occupiedFraction = Math.max(
    (projection.maxX - projection.minX) / (projection.halfWidth * 2),
    (projection.maxY - projection.minY) / (projection.halfHeight * 2)
  );
  expect(occupiedFraction, diagnostic).toBeGreaterThanOrEqual(0.45);
}

async function captureCanvasScreenshot(page: Page, path: string) {
  // Read the current DOM rectangle directly. Playwright boundingBox() waits for
  // layout stability, which a continuously rendered WebGL canvas never reaches.
  const bounds = await page.locator('canvas').evaluate((canvas) => {
    const rect = canvas.getBoundingClientRect();
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  });
  if (bounds.width <= 0 || bounds.height <= 0) throw new Error('WebGL canvas is not visible');
  if (bounds.width !== 960 || bounds.height !== 675) {
    throw new Error(`Gallery screenshot canvas must be 960×675 CSS pixels; received ${bounds.width}×${bounds.height}`);
  }
  // Element screenshots wait for layout stability, which never occurs while
  // the WebGL canvas is continuously rendered. A clipped page screenshot
  // captures the same canvas pixels without that element-stability wait.
  await page.screenshot({
    path,
    clip: bounds,
    animations: 'disabled',
    scale: 'css',
    type: 'jpeg',
    quality: 90,
    timeout: 30_000
  });
}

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

test('controllable Leon loads the bundled GLB and activates its animation controller', { tag: ['@chromium-06', '@webkit-01'] }, async ({ page }) => {
  test.setTimeout(180_000);
  const assetResponses = new Map<string, number>();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path === '/assets/characters/leon.glb') assetResponses.set(path, response.status());
  });

  await startGame(page);
  await expect.poll(() => assetResponses.get('/assets/characters/leon.glb'), { timeout: 30000 }).toBe(200);
  await expect.poll(() => page.evaluate(() => {
    const leon = window.__gameDebug!().characterAssets.find((character) => character.id === 'leon');
    return Boolean(leon?.loaded || leon?.failed);
  }), { timeout: 30000 }).toBe(true);
  const leon = await page.evaluate(() => window.__gameDebug!().characterAssets.find((character) => character.id === 'leon'));
  expect(leon?.loaded, `Leon GLB load failed: ${leon?.error ?? 'no error recorded'}`).toBe(true);
  expect(leon?.failed).toBe(false);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().heroUsesExternalGlb), { timeout: 30000 }).toBe(true);
  const bounds = await page.evaluate(() => window.__gameDebug!(true).heroBounds);
  if (!bounds) throw new Error('Controllable Leon bounds are unavailable');
  expect(bounds.height).toBeGreaterThan(2.1);
  expect(bounds.height).toBeLessThan(2.8);
  expect(bounds.minY).toBeGreaterThanOrEqual(-0.12);
  expect(bounds.minY).toBeLessThan(0.12);
  expect(bounds.groundGap).toBeGreaterThan(-0.08);
  expect(bounds.groundGap).toBeLessThan(0.16);
});

test('Leon source-rig village resident remains grounded and within the resident height budget', { tag: ['@chromium-03', '@webkit-03'] }, async ({ page }) => {
  await startGame(page);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().leonResidentLoaded), { timeout: 45000 }).toBe(true);
  const bounds = await page.evaluate(() => window.__gameDebug!(true).leonResidentBounds);
  expect(bounds).not.toBeNull();
  expect(bounds!.height).toBeGreaterThan(1.2);
  expect(bounds!.height).toBeLessThan(2.2);
  expect(bounds!.minY).toBeGreaterThanOrEqual(-0.12);
  expect(bounds!.minY).toBeLessThan(0.12);
  expect(Math.abs(bounds!.rootY)).toBeLessThan(0.04);
});



test('all 17 party and story characters share valid height and ground placement', { tag: ['@chromium-01', '@webkit-03'] }, async ({ page }) => {
  test.setTimeout(180_000);
  await startGame(page);

  // Load party GLBs sequentially for this audit; normal gameplay remains lazy
  // and does not download the full party into mobile memory at startup.
  await page.evaluate(async () => {
    await window.__gameDebug!().requestAllPartyAssets();
  });
  await expect.poll(() => page.evaluate(() =>
    window.__gameDebug!(true).characterPlacements
      .filter(({ id }) => id.startsWith('villager:') || id === 'elder' || id === 'king')
      .every(({ loaded }) => loaded)
  ), { timeout: 45000 }).toBe(true);

  const placements = await page.evaluate(() => window.__gameDebug!(true).characterPlacements);
  expect(placements).toHaveLength(17);

  for (const character of placements) {
    expect(character.loaded, `${character.id} should have its authored model loaded`).toBe(true);
    expect(Number.isFinite(character.rootX), `${character.id} root X should be finite`).toBe(true);
    expect(Number.isFinite(character.rootZ), `${character.id} root Z should be finite`).toBe(true);
    expect(Number.isFinite(character.rotationY), `${character.id} root rotation should be finite`).toBe(true);
    expect(Number.isFinite(character.height), `${character.id} height should be finite`).toBe(true);
    expect(character.height, `${character.id} should have a plausible world height`).toBeGreaterThan(0.9);
    expect(character.height, `${character.id} should have a plausible world height`).toBeLessThan(2.7);
    expect(character.groundGap, `${character.id} should remain near the terrain surface`).toBeGreaterThan(-0.08);
    expect(character.groundGap, `${character.id} should remain near the terrain surface`).toBeLessThan(0.16);
  }

  const expectedPartyHeights: Record<string, number> = {
    leon: 2.42, seria: 1.92, rize: 1.48, gran: 2.18, gear: 1.55, asha: 1.82, zelevan: 2.08
  };
  for (const [id, targetHeight] of Object.entries(expectedPartyHeights)) {
    const character = placements.find((entry) => entry.id === id);
    expect(character, `${id} should be included in the placement audit`).toBeDefined();
    expect(Math.abs((character!.normalizedHeight ?? Number.NaN) - targetHeight), `${id} should match its configured height`).toBeLessThan(0.01);
  }
});

test('opening scene advances when its next control is activated', { tag: ['@chromium-05', '@webkit-01'] }, async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.__gameDebug?.().runtimeReady ?? false), { timeout: 75000 }).toBe(true);
  await expect(page.locator('#opening-progress')).toHaveText('1 / 6');
  await page.locator('#opening-next').click();
  await expect(page.locator('#opening-progress')).toHaveText('2 / 6');
});

test('game boots and shows the mobile controls', { tag: ['@chromium-01', '@webkit-03'] }, async ({ page }) => {
  await startGame(page);
  await expect(page.locator('[data-dir="up"]')).toBeVisible();
  await expect(page.locator('#objective')).toContainText('村長');
  await expect(page.locator('canvas')).toBeVisible();
});

test('villagers load the existing idle, walk and jog animation clips', { tag: ['@chromium-08', '@webkit-02'] }, async ({ page }) => {
  const assetResponses = new Map<string, number>();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith('/assets/characters/')) assetResponses.set(path, response.status());
  });

  await startGame(page);
  await expect.poll(() => assetResponses.get('/assets/characters/animation-source.glb'), { timeout: 30000 }).toBe(200);
  await expect.poll(
    () => page.evaluate(() => window.__gameDebug!().residentAnimationClipNames),
    { timeout: 30_000 }
  ).toEqual(expect.arrayContaining(['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop']));

  const observedModes = new Set<string>();
  await expect.poll(async () => {
    const modes = await page.evaluate(() => window.__gameDebug!().residentAnimationModes);
    modes.forEach((mode) => observedModes.add(mode));
    return observedModes.has('Walk_Loop');
  }, { timeout: 30_000 }).toBe(true);
});

test('first village resident uses the preserved Leon model and matching locomotion clips', { tag: ['@chromium-10', '@webkit-02'] }, async ({ page }) => {
  const assetResponses = new Map<string, number>();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path === '/assets/characters/leon-villager.glb' || path.startsWith('/assets/characters/source/leon/')) {
      assetResponses.set(path, response.status());
    }
  });

  await startGame(page);
  await expect.poll(
    () => assetResponses.get('/assets/characters/leon-villager.glb'),
    { timeout: 45000 }
  ).toBe(200);
  for (const asset of ['idle', 'walk', 'run']) {
    await expect.poll(
      () => assetResponses.get(`/assets/characters/source/leon/${asset}.glb`),
      { timeout: 45000 }
    ).toBe(200);
  }
  await expect.poll(
    () => page.evaluate(() => window.__gameDebug!().leonResidentLoaded),
    { timeout: 45000 }
  ).toBe(true);
  await expect.poll(
    () => page.evaluate(() => window.__gameDebug!().leonResidentAnimationModes),
    { timeout: 30000 }
  ).toContain('Casual_Walk');
  await expect.poll(
    () => page.evaluate(() => window.__gameDebug!().leonResidentAnimationModes),
    { timeout: 30000 }
  ).toContain('Running');
});

test('holding the up direction moves the player north', { tag: ['@chromium-09', '@webkit-02'] }, async ({ page }, testInfo) => {
  await startGame(page);
  const before = await page.evaluate(() => window.__gameDebug!().z);
  const initialFrameDiagnostics = await page.evaluate(() => (window.__gameDebug!() as any).frameDiagnostics);
  expect(initialFrameDiagnostics, 'Frame-loop diagnostics should separate scheduling, update, and render costs').toMatchObject({
    callbackCount: expect.any(Number),
    lastTimestamp: expect.any(Number),
    lastInterval: expect.any(Number),
    callbackDuration: expect.any(Number),
    movementUpdateDuration: expect.any(Number),
    renderDuration: expect.any(Number),
    movementToRenderGap: expect.any(Number),
    renderStartedAt: expect.any(Number),
    renderEndedAt: expect.any(Number),
    rawDelta: expect.any(Number),
    movementUpdateCount: expect.any(Number),
    lastMovement: expect.any(Object)
  });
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
    try {
      await page.waitForFunction(
        (initialZ) => window.__gameDebug!().z < initialZ,
        before,
        { timeout: 5000 }
      );
    } catch (error) {
      // Sample through the failure window while the pointer is still held.
      // Node-side waits ensure the sampling continues even if the page's rAF loop stalls.
      const diagnosticSamples = [];
      for (let sample = 0; sample < 8; sample += 1) {
        diagnosticSamples.push(await page.evaluate(() => {
          const debug = window.__gameDebug!();
          const frame = debug.frameDiagnostics;
          return {
            capturedAt: performance.now(),
            coordinates: { x: debug.x, y: debug.heroY, z: debug.z },
            heldDirections: [...debug.heldDirections],
            movementStatus: debug.movementStatus,
            animationFrames: debug.animationFrames,
            lastDelta: debug.lastDelta,
            frameDiagnostics: frame ? {
              callbackCount: frame.callbackCount,
              lastTimestamp: frame.lastTimestamp,
              lastInterval: frame.lastInterval,
              rawDelta: frame.rawDelta,
              movementUpdateCount: frame.movementUpdateCount,
              lastMovement: frame.lastMovement
            } : null,
            gates: {
              dialogueActive: debug.dialogueActive,
              dialogueOpen: debug.dialogueOpen,
              battleActive: debug.battleActive,
              characterGalleryOpen: debug.characterGalleryOpen
            },
            viewport: {
              width: window.innerWidth,
              height: window.innerHeight,
              devicePixelRatio: window.devicePixelRatio,
              canvasWidth: document.querySelector('canvas')?.width ?? null,
              canvasHeight: document.querySelector('canvas')?.height ?? null,
              visibilityState: document.visibilityState,
              hasFocus: document.hasFocus()
            },
            rendererInfo: debug.rendererInfo,
            longTasks: performance.getEntriesByType('longtask').map((entry) => ({
              startTime: Math.round(entry.startTime),
              duration: Math.round(entry.duration)
            })),
            glbResources: performance.getEntriesByType('resource')
              .filter((entry): entry is PerformanceResourceTiming =>
                entry instanceof PerformanceResourceTiming && /\.glb(?:$|\?)/i.test(entry.name)
              )
              .map((entry) => ({
                name: entry.name.split('/').slice(-3).join('/'),
                startTime: Math.round(entry.startTime),
                duration: Math.round(entry.duration),
                transferSize: entry.transferSize,
                encodedBodySize: entry.encodedBodySize,
                decodedBodySize: entry.decodedBodySize
              }))
          };
        }));
        if (sample < 7) await page.waitForTimeout(250);
      }
      const diagnostic = diagnosticSamples[diagnosticSamples.length - 1];
      const failureArtifact = {
        test: testInfo.title,
        project: testInfo.project.name,
        retry: testInfo.retry,
        initialZ: before,
        final: diagnostic,
        samples: diagnosticSamples
      };
      await testInfo.attach('frame-diagnostics', {
        body: Buffer.from(JSON.stringify(failureArtifact, null, 2)),
        contentType: 'application/json'
      });
      // One compact structured line survives in Actions logs and the trace console.
      console.error(formatMovementDiagnosticLog(failureArtifact));
      throw new Error(`Player did not move north; sampled movement diagnostics: ${JSON.stringify(diagnostic)}; ${String(error)}`);
    }
    const timingMarks = await page.evaluate(() => performance.getEntriesByType('mark')
      .map((entry) => entry.name)
      .filter((name) => name.startsWith('game:movement-update:') || name.startsWith('game:render:')));
    expect(hasRequiredMovementTimingMarks(timingMarks), JSON.stringify(timingMarks)).toBe(true);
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


test('DPR=1 diagnostic run repeats the northward movement sequence', { tag: ['@chromium-10', '@webkit-02'] }, async ({ page }, testInfo) => {
  await startGame(page, '/?diagnostic-dpr=1');
  const before = await page.evaluate(() => window.__gameDebug!().z);
  const up = page.locator('[data-dir="up"]');
  await expect(up).toBeVisible();
  await up.dispatchEvent('pointerdown', {
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    buttons: 1,
    isPrimary: true,
  });
  let moved = false;
  try {
    await expect.poll(() => page.evaluate(() => window.__gameDebug!().heldDirections), { timeout: 5000 }).toContain('up');
    try {
      await page.waitForFunction((initialZ) => window.__gameDebug!().z < initialZ, before, { timeout: 5000 });
      moved = true;
    } catch {
      moved = false;
    }
  } finally {
    await up.dispatchEvent('pointerup', {
      pointerId: 1,
      pointerType: 'mouse',
      button: 0,
      buttons: 0,
      isPrimary: true,
    });
  }
  const diagnostic = await page.evaluate(() => {
    const debug = window.__gameDebug!();
    const canvas = document.querySelector('canvas');
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio },
      canvas: { width: canvas?.width ?? null, height: canvas?.height ?? null },
      frameDiagnostics: debug.frameDiagnostics,
      timingMarks: performance.getEntriesByType('mark').map((entry) => entry.name)
        .filter((name) => name.startsWith('game:movement-update:') || name.startsWith('game:render:'))
    };
  });
  await testInfo.attach('dpr-1-frame-diagnostics', {
    body: Buffer.from(JSON.stringify({ moved, initialZ: before, ...diagnostic }, null, 2)),
    contentType: 'application/json'
  });
  console.log(formatMovementDiagnosticLog({ mode: 'dpr-1', moved, initialZ: before, ...diagnostic }));
  expect(diagnostic.canvas.width).toBe(diagnostic.viewport.width);
  expect(diagnostic.canvas.height).toBe(diagnostic.viewport.height);
  expect(moved, JSON.stringify(diagnostic)).toBe(true);
});

test('keyboard movement and run controls release cleanly on blur', { tag: ['@chromium-03', '@webkit-03'] }, async ({ page }) => {
  await startGame(page);
  const before = await page.evaluate(() => window.__gameDebug!().z);
  await page.keyboard.down('w');
  // Keep the movement and key-state checks in one browser-side wait. The
  // WebGL render loop can make separate page.evaluate polling calls consume
  // the short default expect.poll timeout even after the key is registered.
  await page.waitForFunction(
    (initialZ) => {
      const debug = window.__gameDebug!();
      return debug.z < initialZ && debug.inputKeys.includes('w');
    },
    before,
    { timeout: 15_000 }
  );

  await page.keyboard.down('Shift');
  await page.waitForFunction(
    () => window.__gameDebug!().inputKeys.includes('shift'),
    undefined,
    { timeout: 15_000 }
  );
  const runToggle = page.locator('#run-toggle');
  await runToggle.click();
  await expect(runToggle).toHaveAttribute('aria-pressed', 'true');

  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().inputKeys)).toEqual([]);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().heldDirections)).toEqual([]);
  await expect(runToggle).toHaveAttribute('aria-pressed', 'false');

  // The blur handler releases all game inputs; browser key-up cleanup after blur is redundant.
  // Avoid sending key-up events for keys the page has already released.
});


test('opening the character gallery resets the run toggle and held direction control', { tag: ['@chromium-07', '@webkit-02'] }, async ({ page }) => {
  await startGame(page);
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(`${error.name}: ${error.message}`));

  const up = page.locator('[data-dir="up"]');
  await up.dispatchEvent('pointerdown', {
    pointerId: 42,
    pointerType: 'touch',
    button: 0,
    buttons: 1,
    isPrimary: true,
  });
  // This WebGL-heavy page can block the browser main thread long enough for a
  // separate expect.poll/page.evaluate call to exceed its default 5s budget.
  await page.waitForFunction(
    () => window.__gameDebug!().heldDirections.includes('up'),
    undefined,
    { timeout: 15_000 }
  );
  expect(pageErrors).toEqual([]);

  const runToggle = page.locator('#run-toggle');
  await runToggle.click();
  await expect(runToggle).toHaveAttribute('aria-pressed', 'true');

  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().heldDirections)).toEqual([]);
  await expect(runToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(runToggle).not.toHaveClass(/active/);
  await expect(up).not.toHaveClass(/pressed/);
});

test('game scene stays free of uncaught runtime errors', { tag: ['@chromium-07', '@webkit-01'] }, async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(`${error.message}\n${error.stack ?? 'No stack available'}`));
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(1200);
  expect(pageErrors).toEqual([]);
});

test('mobile dialogue stays above the action controls', { tag: ['@chromium-10', '@webkit-02'] }, async ({ page }) => {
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

test('all seven optimized party GLBs serve their expected rigs and animation clips', { tag: ['@chromium-06', '@webkit-01'] }, async ({ request }) => {
  const villagerBase = await request.get('/assets/characters/source/leon/villager-base.glb');
  expect(villagerBase.status(), 'original Leon source asset should remain available').toBe(200);
  const preservedHero = await request.get('/assets/characters/leon-villager.glb');
  expect(preservedHero.status(), 'previous protagonist model should remain available for villagers').toBe(200);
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

test('forest wolf Meshy model and four animation clips load successfully', { tag: ['@chromium-05', '@webkit-02'] }, async ({ page }) => {
  const assetResponses = new Map<string, number>();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith('/assets/monsters/forest/')) assetResponses.set(path, response.status());
  });

  await startGame(page);
  await page.evaluate(() => localStorage.setItem('refrain-ch1', JSON.stringify({
    x: -9, z: -13, hp: 100, mp: 30, memory: 0, chapterStage: 1, dialogueOpen: false
  })));
  await page.locator('#load').click();
  await page.locator('#interact').click();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().battleActive), { timeout: 5000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().forestWolfModelLoaded), { timeout: 30000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().forestWolfAnimationsLoaded), { timeout: 30000 }).toBe(4);
  for (const path of [
    '/assets/monsters/forest/forest-wolf.glb',
    '/assets/monsters/forest/animations/wolf-idle.glb',
    '/assets/monsters/forest/animations/wolf-alert.glb',
    '/assets/monsters/forest/animations/wolf-lunge.glb',
    '/assets/monsters/forest/animations/wolf-death.glb'
  ]) {
    expect(assetResponses.get(path), `${path} should load`).toBe(200);
  }
});

test('visible party members load their bundled character models and animation controllers', { tag: ['@chromium-06', '@webkit-02'] }, async ({ page }) => {
  const assetResponses = new Map<string, number>();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (
      path.startsWith('/assets/characters/')
      || path.endsWith('/basis/basis_transcoder.js')
      || path.endsWith('/basis/basis_transcoder.wasm')
    ) assetResponses.set(path, response.status());
  });

  await startGame(page);
  // The controllable Leon's GLB is verified by the dedicated test above.
  await expect.poll(() => assetResponses.get('/basis/basis_transcoder.js'), { timeout: 15000 }).toBe(200);
  await expect.poll(() => assetResponses.get('/basis/basis_transcoder.wasm'), { timeout: 15000 }).toBe(200);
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

test('closing the character gallery never reveals Seria fallback while her GLB is loading', { tag: ['@chromium-04', '@webkit-01'] }, async ({ page }) => {
  test.setTimeout(180_000);
  let releaseSeriaAsset!: () => void;
  let seriaAssetRequested!: () => void;
  const seriaAssetReady = new Promise<void>((resolve) => { releaseSeriaAsset = resolve; });
  const seriaAssetRequest = new Promise<void>((resolve) => { seriaAssetRequested = resolve; });
  await page.route('**/assets/characters/seria.glb', async (route) => {
    seriaAssetRequested();
    const response = await route.fetch();
    await seriaAssetReady;
    await route.fulfill({ response });
  });

  await startGame(page);
  const initialSeriaVisibility = await page.evaluate(() =>
    window.__gameDebug!().characterAssets.find((character) => character.id === 'seria')?.visible ?? false
  );
  await page.locator('#character-gallery-toggle').click();
  const gallery = page.locator('#character-gallery');
  await expect(gallery).toBeVisible();
  // The audit gallery loads models lazily when a character is selected.
  await page.locator('#character-gallery-select-seria').click();
  await seriaAssetRequest;

  const seria = () => page.evaluate(() => {
    const debug = window.__gameDebug!();
    return debug.characterAssets.find((character) => character.id === 'seria');
  });
  try {
    await expect.poll(async () => (await seria())?.loading, { timeout: 15000 }).toBe(true);
    expect((await seria())?.lifecycleState).toBe('loading');
    expect((await seria())?.visible).toBe(true);

    await page.locator('#character-gallery-close').click();
    await expect(gallery).toBeHidden({ timeout: 30000 });
    // Closing the gallery must restore the actor's pre-gallery visibility,
    // not force a character that was hidden in gameplay to become visible.
    expect((await seria())?.visible).toBe(initialSeriaVisibility);
    expect((await seria())?.fallbackVisible).toBe(false);

    releaseSeriaAsset();
    await expect.poll(async () => {
      const state = await seria();
      return state?.loaded === true || state?.failed === true;
    }, { timeout: 60000 }).toBe(true);
    const finalSeriaState = await seria();
    expect(finalSeriaState?.failed, 'Seria GLB should not fail after the intercepted response is released').toBe(false);
    expect(finalSeriaState?.loaded).toBe(true);
    expect((await seria())?.visible).toBe(initialSeriaVisibility);
    expect((await seria())?.fallbackVisible).toBe(false);
    expect((await seria())?.lifecycleState).toBe('ready');
  } finally {
    releaseSeriaAsset();
  }
});

test('mobile camera zoom controls remain visible and functional', { tag: ['@chromium-07', '@webkit-03'] }, async ({ page }) => {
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


test('gallery camera controls are enabled only while the gallery is open', { tag: ['@chromium-08', '@webkit-02'] }, async ({ page }) => {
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

test('renderer performance diagnostics expose finite non-negative counters', { tag: ['@chromium-09', '@webkit-02'] }, async ({ page }) => {
  await startGame(page);
  await expect.poll(() => page.evaluate(() => {
    const debug = window.__gameDebug!() as unknown as Record<string, any>;
    const info = debug['rendererInfo'] as {
      render?: { calls?: number; triangles?: number; points?: number; lines?: number };
      memory?: { geometries?: number; textures?: number };
    } | undefined;
    if (!info?.render || !info.memory) return false;
    const values = [
      info.render.calls, info.render.triangles, info.render.points, info.render.lines,
      info.memory.geometries, info.memory.textures
    ];
    return values.every((value) => typeof value === 'number' && Number.isFinite(value) && value >= 0);
  }), { timeout: 10000 }).toBe(true);
});

test('terrain receives shadows without casting a shadow of its own', { tag: ['@chromium-09', '@webkit-02'] }, async ({ page }) => {
  await startGame(page);
  const groundShadow = await page.evaluate(() => {
    const debug = window.__gameDebug!() as unknown as Record<string, any>;
    return debug['groundShadow'];
  });
  expect(groundShadow).toEqual({ castShadow: false, receiveShadow: true });
});

test('character gallery accessibility has no critical or serious violations', { tag: ['@chromium-04', '@webkit-03'] }, async ({ page }) => {
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();

  const results = await new AxeBuilder({ page })
    .include('#character-gallery')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const severe = results.violations.filter((violation) =>
    violation.impact === 'critical' || violation.impact === 'serious'
  );
  const minor = results.violations.filter((violation) =>
    violation.impact !== 'critical' && violation.impact !== 'serious'
  );
  for (const violation of minor) {
    console.warn(`axe-core ${violation.impact}: ${violation.id} — ${violation.help}`);
  }
  expect(severe, JSON.stringify(severe.map(({ id, help, nodes }) => ({
    id, help, targets: nodes.map((node) => node.target)
  })), null, 2)).toEqual([]);
});


test('character gallery zoom-in changes the actual camera distance', { tag: ['@chromium-02', '@webkit-03'] }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().galleryCameraControlsEnabled)).toBe(true);

  await waitForGalleryCameraToSettle(page);
  const distanceBefore = await page.evaluate(() => window.__gameDebug!().galleryCameraDistance);
  await page.locator('#zoom-in').click();
  await expect(page.locator('#zoom-level')).toHaveText('88%');
  await waitForGalleryCameraToSettle(page);
  await expect.poll(
    () => page.evaluate(() => window.__gameDebug!().galleryCameraDistance),
    { timeout: 10_000 }
  ).toBeLessThan(distanceBefore - 0.1);

  await page.locator('#character-gallery-close').click();
});



test('character gallery opens with a real pointer tap at mobile viewport', { tag: ['@chromium-08', '@webkit-01'] }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();
  await expect(page.locator('#character-gallery-close')).toBeInViewport();
  await page.locator('#character-gallery-close').click();
  await expect(page.locator('#character-gallery')).toBeHidden();
});

async function captureCharacterGalleryReviewGroup(
  page: Page,
  testInfo: TestInfo,
  characterIds: readonly string[],
  capturesControls: boolean
) {
  await page.setViewportSize({ width: 960, height: 675 });
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();

  const gallery = page.locator('#character-gallery');
  for (const [index, id] of characterIds.entries()) {
    const selectButton = page.locator('#character-gallery-select-' + id);
    await selectButton.click();
    await expect(selectButton).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate((characterId) =>
      window.__gameDebug!().characterAssets.some((asset) =>
        asset.id === characterId && asset.loaded && !asset.failed
      ), id), { timeout: 60_000 }).toBe(true);

    if (capturesControls && index === 0) {
      const roster = page.locator('.character-gallery-roster');
      for (const name of ['レオン', 'セリア', 'リゼ', 'グラン', 'ギア', 'アシャ', 'ゼルヴァン']) {
        await expect(roster).toContainText(name);
      }
      await gallery.screenshot({
        path: testInfo.outputPath('party-gallery-controls-desktop.png'),
        animations: 'disabled',
        timeout: 30_000
      });
    }

    for (const view of ['front', 'right', 'back', 'left'] as const) {
      await page.locator('#character-gallery-view-' + view).click();
      await waitForGalleryCameraToSettle(page);
      await expectGalleryBoundsWithinSafeStage(page);
      const screenshotPath = testInfo.outputPath('character-audit-' + id + '-' + view + '.jpg');
      await captureCanvasScreenshot(page, screenshotPath);
      expect(existsSync(screenshotPath), `${id} ${view} review screenshot should be saved`).toBe(true);
    }
  }

  // Use the accessible control and a real click for teardown. The failed CI
  // trace showed the close button visible while the id-based locator stalled.
  await page.getByRole('button', { name: '閉じる ✕' }).click();
  await expect(gallery).toBeHidden();
}


test('character gallery visual review group 01 captures Leon, Seria and Rize', { tag: ['@visual-01'] }, async ({ page }, testInfo) => {
  test.setTimeout(360_000);
  await captureCharacterGalleryReviewGroup(page, testInfo, ['leon', 'seria', 'rize'], true);
});

test('character gallery visual review group 02 captures Gran and Gear', { tag: ['@visual-02'] }, async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  await captureCharacterGalleryReviewGroup(page, testInfo, ['gran', 'gear'], false);
});

test('character gallery visual review group 03 captures Asha and Zelevan', { tag: ['@visual-03'] }, async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  await captureCharacterGalleryReviewGroup(page, testInfo, ['asha', 'zelevan'], false);
});

test('character gallery controls remain reachable in a short mobile viewport', { tag: ['@chromium-10', '@webkit-03'] }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  const gallery = page.locator('#character-gallery');
  await expect(gallery).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().characterAssets.some(
    (asset) => asset.id === 'leon' && asset.loaded && !asset.failed
  )), { timeout: 60_000 }).toBe(true);
  await waitForGalleryCameraToSettle(page);
  await expectGalleryBoundsWithinSafeStage(page);

  // Resizing while the gallery is open must recompute the safe-stage fit.
  await page.setViewportSize({ width: 1280, height: 900 });
  await waitForGalleryCameraToSettle(page);
  await expectGalleryBoundsWithinSafeStage(page);
  await page.setViewportSize({ width: 390, height: 560 });
  await waitForGalleryCameraToSettle(page);
  await expectGalleryBoundsWithinSafeStage(page);

  const panel = page.locator('.character-gallery-panel');
  const scrollMetrics = await panel.evaluate((element) => ({
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight
  }));
  expect(scrollMetrics.scrollHeight).toBeGreaterThan(scrollMetrics.clientHeight);

  const lastCharacter = page.locator('#character-gallery-select-zelevan');
  await lastCharacter.scrollIntoViewIfNeeded();
  await expect(lastCharacter).toBeInViewport();
  await expect(page.locator('#character-gallery-close')).toBeInViewport();
});




test('character gallery selects Leon as the single-character inspection target', { tag: ['@chromium-09', '@webkit-03'] }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  await expect(page.locator('#character-gallery')).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().gallerySceneIsolated)).toBe(true);
  // Keep the selection test lightweight: selection must work while assets load,
  // and loading every GLB here adds no coverage to the selection contract.
  const ids = ['leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'];
  for (const id of ids) await expect(page.locator(`#character-gallery-select-${id}`)).toBeVisible();
  await expect(page.locator('#character-gallery-select-leon')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#character-gallery-selected-name')).toHaveText('レオン');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().characterAssets.filter((asset) => asset.visible).map((asset) => asset.id)))
    .toEqual(['leon']);

  await page.locator('#character-gallery-select-seria').click();
  await expect(page.locator('#character-gallery-select-seria')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#character-gallery-selected-name')).toHaveText('セリア');
  await expect.poll(() => page.evaluate(() => window.__gameDebug!().characterAssets.filter((asset) => asset.visible).map((asset) => asset.id)))
    .toEqual(['seria']);
  await page.locator('#character-gallery-close').click();
});


test('gallery camera diagnostics expose requested and actual pose state', { tag: ['@chromium-02', '@webkit-01'] }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  await expect.poll(() => page.evaluate(() =>
    window.__gameDebug!().characterAssets.find((asset) => asset.id === 'leon')?.loaded
  ), { timeout: 30_000 }).toBe(true);
  await page.locator('#character-gallery-view-left').click();
  await expect.poll(() => page.evaluate(() => {
    const projection = window.__gameDebug!(true).galleryProjection as any;
    return Boolean(projection?.lastRequest
      && projection.lastRequest.position
      && projection.lastRequest.target
      && typeof projection.lastRequest.controlsActive === 'boolean'
      && Number.isFinite(projection.lastRequest.requestId));
  }), { timeout: 5_000 }).toBe(true);

  // Camera settling must be observable without recomputing skinned bounds or projections.
  const lightweightPose = await page.evaluate(() => (window.__gameDebug!() as any).galleryCameraPose);
  expect(lightweightPose).toMatchObject({
    position: { x: expect.any(Number), y: expect.any(Number), z: expect.any(Number) },
    target: { x: expect.any(Number), y: expect.any(Number), z: expect.any(Number) },
    controlsActive: expect.any(Boolean),
    requestId: expect.any(Number)
  });

  await waitForGalleryCameraToSettle(page);
  const poseDifference = await page.evaluate(() => {
    const projection = window.__gameDebug!(true).galleryProjection as any;
    const request = projection?.lastRequest;
    if (!request) return null;
    return {
      view: request.view,
      position: Math.max(
        Math.abs(projection.cameraPosition.x - request.position.x),
        Math.abs(projection.cameraPosition.y - request.position.y),
        Math.abs(projection.cameraPosition.z - request.position.z)
      ),
      target: Math.max(
        Math.abs(projection.cameraTarget.x - request.target.x),
        Math.abs(projection.cameraTarget.y - request.target.y),
        Math.abs(projection.cameraTarget.z - request.target.z)
      )
    };
  });
  expect(poseDifference).not.toBeNull();
  expect(poseDifference?.view).toBe('left');
  expect(poseDifference?.position ?? Infinity).toBeLessThan(0.01);
  expect(poseDifference?.target ?? Infinity).toBeLessThan(0.01);
});

test('character gallery view presets issue distinct camera requests and settle', { tag: ['@chromium-04', '@webkit-01'] }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await startGame(page);
  await page.locator('#character-gallery-toggle').click();
  await expect.poll(() => page.evaluate(() =>
    window.__gameDebug!().characterAssets.find((asset) => asset.id === 'leon')?.loaded
  ), { timeout: 30_000 }).toBe(true);

  let previousCameraRequestId = await page.evaluate(() =>
    window.__gameDebug!().galleryCameraPose.requestId
  );
  for (const id of ['front', 'right', 'back', 'left']) {
    const button = page.locator(`#character-gallery-view-${id}`);
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => page.evaluate(() =>
      window.__gameDebug!().galleryCameraPose.requestId
    )).toBeGreaterThan(previousCameraRequestId);
    previousCameraRequestId = await page.evaluate(() =>
      window.__gameDebug!().galleryCameraPose.requestId
    );
  }

  // Every preset must issue a distinct camera request; wait for the final
  // preset to settle once rather than serializing four full transitions.
  await waitForGalleryCameraToSettle(page);
  await page.locator('#character-gallery-close').click();
  await expect.poll(() => page.evaluate(() =>
    window.__gameDebug!().galleryCameraControlsEnabled
  )).toBe(false);
});

test('character gallery animation previews and character switching preserve gameplay state', { tag: ['@chromium-01', '@webkit-03'] }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await startGame(page);
  const {
    placements: originalGameplayPlacements,
    visibility: originalGameplayVisibility
  } = await page.evaluate(() => {
    const transforms = window.__gameDebug!().characterTransforms;
    return {
      // Village residents keep patrolling while the gallery is open; compare fixed actors only.
      placements: transforms
        .filter((entry) => !entry.id.startsWith('villager:'))
        .map(({ id, rootX, rootZ, rotationY, visible }) =>
          ({ id, rootX, rootZ, rotationY, visible })
        ),
      visibility: transforms.map(({ id, visible }) => ({ id, visible }))
    };
  });
  expect(originalGameplayPlacements.length).toBeGreaterThan(0);
  expect(originalGameplayPlacements.every((placement) =>
    Number.isFinite(placement.rootX)
    && Number.isFinite(placement.rootZ)
    && Number.isFinite(placement.rotationY)
  )).toBe(true);

  await page.locator('#character-gallery-toggle').click();
  await expect.poll(() => page.evaluate(() =>
    window.__gameDebug!().characterAssets.find((asset) => asset.id === 'leon')?.loaded
  ), { timeout: 30_000 }).toBe(true);
  const before = await page.evaluate(() => {
    const leon = window.__gameDebug!().characterTransforms.find((entry) => entry.id === 'leon');
    return {
      rootX: leon?.rootX,
      rootZ: leon?.rootZ,
      rotationY: leon?.rotationY,
      visible: leon?.visible
    };
  });
  expect(before.rootX).toEqual(expect.any(Number));
  expect(before.rootZ).toEqual(expect.any(Number));
  expect(before.rotationY).toEqual(expect.any(Number));

  const walk = page.locator('[data-gallery-motion="walk"]');
  await expect(walk).toBeEnabled();
  await walk.click();
  await expect(walk).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(600);
  await expect(walk).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#character-gallery-select-gear').click();
  await expect(page.locator('#character-gallery-static-note')).toBeVisible();
  await expect(page.locator('[data-gallery-motion="idle"]')).toBeDisabled();
  await page.locator('#character-gallery-select-leon').click();

  const after = await page.evaluate(() => {
    const leon = window.__gameDebug!().characterTransforms.find((entry) => entry.id === 'leon');
    return {
      rootX: leon?.rootX,
      rootZ: leon?.rootZ,
      rotationY: leon?.rotationY,
      visible: leon?.visible
    };
  });
  expect(after).toEqual(before);
  await page.locator('#character-gallery-close').click();
  await expect.poll(() => page.evaluate(() =>
    window.__gameDebug!().galleryCameraControlsEnabled
  )).toBe(false);

  const {
    placements: restoredGameplayPlacements,
    visibility: restoredGameplayVisibility
  } = await page.evaluate(() => {
    const transforms = window.__gameDebug!().characterTransforms;
    return {
      placements: transforms
        .filter((entry) => !entry.id.startsWith('villager:'))
        .map(({ id, rootX, rootZ, rotationY, visible }) =>
          ({ id, rootX, rootZ, rotationY, visible })
        ),
      visibility: transforms.map(({ id, visible }) => ({ id, visible }))
    };
  });
  expect(restoredGameplayPlacements).toEqual(originalGameplayPlacements);
  expect(restoredGameplayVisibility).toEqual(originalGameplayVisibility);
});

test('terrain shadow benchmark records 30 distinct WebKit frames for the selected caster mode', { tag: ['@chromium-09', '@webkit-02', '@terrain-shadow-benchmark'] }, async ({ page }, testInfo) => {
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
