export interface MessageToastElement {
  textContent: string | null;
  classList: {
    add(token: string): void;
    remove(token: string): void;
  };
}

/** Owns the transient message presentation and its auto-hide timer. */
export class MessageToast {
  private timeout: ReturnType<typeof setTimeout> | null = null;
  private disposed = false;

  constructor(private readonly element: MessageToastElement) {}

  show(message: string): void {
    if (this.disposed) return;

    this.element.textContent = message;
    this.element.classList.add('visible');

    if (this.timeout !== null) clearTimeout(this.timeout);
    this.timeout = setTimeout(() => {
      this.element.classList.remove('visible');
      this.timeout = null;
    }, 4_200);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.timeout !== null) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
    this.element.classList.remove('visible');
  }
}
