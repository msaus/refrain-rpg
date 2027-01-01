export interface SaveLoadControlElements {
  readonly saveButton: HTMLButtonElement | null;
  readonly loadButton: HTMLButtonElement | null;
}

export interface SaveLoadControlActions {
  save: () => void;
  load: () => void;
}

export interface BoundSaveLoadControls {
  dispose: () => void;
}

export function bindSaveLoadControls(
  elements: SaveLoadControlElements,
  actions: SaveLoadControlActions
): BoundSaveLoadControls {
  const { saveButton, loadButton } = elements;
  const handleSave = (): void => actions.save();
  const handleLoad = (): void => actions.load();

  saveButton?.addEventListener('click', handleSave);
  loadButton?.addEventListener('click', handleLoad);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    saveButton?.removeEventListener('click', handleSave);
    loadButton?.removeEventListener('click', handleLoad);
  };

  return { dispose };
}
