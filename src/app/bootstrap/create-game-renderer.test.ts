import { describe, expect, it, vi } from 'vitest';
import { createGameRenderer, resolveRenderPixelRatio } from './index';
import type { CreateGameRendererOptions, GameRendererTarget, RenderPixelRatioOptions } from './index';

describe('resolveRenderPixelRatio', () => {
  it('caps compact screens at 1.2', () => {
    const options: RenderPixelRatioOptions = { devicePixelRatio: 3, isCompactScreen: true, diagnosticDprOne: false };
    expect(resolveRenderPixelRatio(options)).toBe(1.2);
  });

  it('caps non-compact screens at 1.5', () => {
    expect(resolveRenderPixelRatio({ devicePixelRatio: 3, isCompactScreen: false, diagnosticDprOne: false })).toBe(1.5);
  });

  it('falls back to one when the device pixel ratio is zero', () => {
    expect(resolveRenderPixelRatio({ devicePixelRatio: 0, isCompactScreen: false, diagnosticDprOne: false })).toBe(1);
  });

  it('uses one in diagnostic mode', () => {
    expect(resolveRenderPixelRatio({ devicePixelRatio: 3, isCompactScreen: false, diagnosticDprOne: true })).toBe(1);
  });
});

describe('createGameRenderer', () => {
  it('configures and mounts the renderer using the compact-screen pixel ratio', () => {
    const canvas = new EventTarget();
    const renderer: GameRendererTarget = {
      domElement: canvas,
      setPixelRatio: vi.fn(),
      setSize: vi.fn(),
      shadowMap: { enabled: false, type: 0 },
      outputColorSpace: '',
      toneMapping: 0,
      toneMappingExposure: 0
    };
    const app = { prepend: vi.fn() };
    const boot = { textContent: '' };
    const configureAssets = vi.fn();
    const createRenderer = vi.fn(() => renderer);

    const options: CreateGameRendererOptions<typeof renderer> = {
      createRenderer,
      boot,
      app,
      width: 390,
      height: 844,
      devicePixelRatio: 3,
      isCompactScreen: true,
      diagnosticDprOne: false,
      configureAssets,
      shadowMapType: 7,
      outputColorSpace: 'srgb',
      toneMapping: 9
    };
    const result = createGameRenderer(options);

    expect(result).toBe(renderer);
    expect(createRenderer).toHaveBeenCalledOnce();
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(1.2);
    expect(configureAssets).toHaveBeenCalledWith(renderer);
    expect(renderer.setSize).toHaveBeenCalledWith(390, 844);
    expect(renderer.shadowMap).toEqual({ enabled: true, type: 7 });
    expect(renderer.outputColorSpace).toBe('srgb');
    expect(renderer.toneMapping).toBe(9);
    expect(renderer.toneMappingExposure).toBe(1.12);
    expect(app.prepend).toHaveBeenCalledWith(canvas);
  });

  it('uses DPR one for diagnostic mode regardless of the device pixel ratio', () => {
    const renderer = {
      domElement: new EventTarget(),
      setPixelRatio: vi.fn(),
      setSize: vi.fn(),
      shadowMap: { enabled: false, type: 0 },
      outputColorSpace: '',
      toneMapping: 0,
      toneMappingExposure: 0
    };

    createGameRenderer({
      createRenderer: () => renderer,
      boot: { textContent: '' },
      app: { prepend: vi.fn() },
      width: 1280,
      height: 900,
      devicePixelRatio: 2,
      isCompactScreen: false,
      diagnosticDprOne: true,
      configureAssets: vi.fn(),
      shadowMapType: 7,
      outputColorSpace: 'srgb',
      toneMapping: 9
    });

    expect(renderer.setPixelRatio).toHaveBeenCalledWith(1);
  });

  it('reports WebGL creation errors in the boot element and rethrows them', () => {
    const boot = { textContent: '' };
    const error = new Error('WebGL unavailable');

    expect(() => createGameRenderer({
      createRenderer: () => { throw error; },
      boot,
      app: { prepend: vi.fn() },
      width: 390,
      height: 844,
      devicePixelRatio: 3,
      isCompactScreen: true,
      diagnosticDprOne: false,
      configureAssets: vi.fn(),
      shadowMapType: 7,
      outputColorSpace: 'srgb',
      toneMapping: 9
    })).toThrow(error);

    expect(boot.textContent).toContain('3D表示を開始できませんでした。SafariのWebGL設定を確認してください。');
    expect(boot.textContent).toContain('WebGL unavailable');
  });
});
