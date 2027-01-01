export interface RendererContextLifecycleTarget {
  domElement: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  setAnimationLoop(callback: (() => void) | null): void;
}

export function registerRendererContextLifecycle(
  renderer: RendererContextLifecycleTarget,
  animate: () => void,
  showMessage: (message: string) => void
): () => void {
  const handleContextLost: EventListener = (event) => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    showMessage('3D描画が一時停止しました。端末の状態を確認しています。');
  };
  const handleContextRestored: EventListener = () => {
    renderer.setAnimationLoop(animate);
    showMessage('3D描画を再開しました。');
  };

  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  return () => {
    renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
  };
}
