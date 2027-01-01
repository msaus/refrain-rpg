export interface CameraZoomControlButton {
  addEventListener(type: 'click', listener: () => void): void;
  removeEventListener(type: 'click', listener: () => void): void;
}

export interface CameraZoomControlElements {
  readonly zoomInButton: CameraZoomControlButton | null;
  readonly zoomOutButton: CameraZoomControlButton | null;
}

export interface CameraZoomControlActions {
  zoomIn(): void;
  zoomOut(): void;
}

/** Binds the existing zoom buttons to runtime-owned camera actions. */
export function bindCameraZoomControls(
  elements: CameraZoomControlElements,
  actions: CameraZoomControlActions
): { dispose(): void } {
  const onZoomIn = (): void => actions.zoomIn();
  const onZoomOut = (): void => actions.zoomOut();

  elements.zoomInButton?.addEventListener('click', onZoomIn);
  elements.zoomOutButton?.addEventListener('click', onZoomOut);

  let disposed = false;
  return {
    dispose(): void {
      if (disposed) return;
      disposed = true;
      elements.zoomInButton?.removeEventListener('click', onZoomIn);
      elements.zoomOutButton?.removeEventListener('click', onZoomOut);
    }
  };
}
