export interface GameRendererTarget {
  domElement: EventTarget;
  setPixelRatio(ratio: number): void;
  setSize(width: number, height: number): void;
  shadowMap: { enabled: boolean; type: number };
  outputColorSpace: string;
  toneMapping: number;
  toneMappingExposure: number;
}

export interface RenderPixelRatioOptions {
  devicePixelRatio: number;
  isCompactScreen: boolean;
  diagnosticDprOne: boolean;
}

export function resolveRenderPixelRatio({
  devicePixelRatio,
  isCompactScreen,
  diagnosticDprOne
}: RenderPixelRatioOptions): number {
  return diagnosticDprOne
    ? 1
    : Math.min(devicePixelRatio || 1, isCompactScreen ? 1.2 : 1.5);
}

export interface CreateGameRendererOptions<T extends GameRendererTarget> {
  createRenderer: () => T;
  boot: { textContent: string | null };
  app: { prepend(element: T['domElement']): void };
  width: number;
  height: number;
  devicePixelRatio: number;
  isCompactScreen: boolean;
  diagnosticDprOne: boolean;
  configureAssets: (renderer: T) => void;
  shadowMapType: number;
  outputColorSpace: string;
  toneMapping: number;
}

export function createGameRenderer<T extends GameRendererTarget>({
  createRenderer,
  boot,
  app,
  width,
  height,
  devicePixelRatio,
  isCompactScreen,
  diagnosticDprOne,
  configureAssets,
  shadowMapType,
  outputColorSpace,
  toneMapping
}: CreateGameRendererOptions<T>): T {
  let renderer: T;
  try {
    renderer = createRenderer();
  } catch (error) {
    boot.textContent = `3D表示を開始できませんでした。SafariのWebGL設定を確認してください。 ${String(error)}`;
    throw error;
  }

  renderer.setPixelRatio(resolveRenderPixelRatio({ devicePixelRatio, isCompactScreen, diagnosticDprOne }));
  configureAssets(renderer);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = shadowMapType;
  renderer.outputColorSpace = outputColorSpace;
  renderer.toneMapping = toneMapping;
  renderer.toneMappingExposure = 1.12;
  app.prepend(renderer.domElement);
  return renderer;
}
