import { afterEach, describe, expect, it, vi } from 'vitest';
import { MessageToast, type MessageToastElement } from './message-toast';

function createElement() {
  const classes = new Set<string>();
  const remove = vi.fn((token: string) => classes.delete(token));
  const add = vi.fn((token: string) => classes.add(token));
  const element: MessageToastElement = {
    textContent: '',
    classList: { add, remove }
  };

  return {
    element,
    classes,
    add,
    remove
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('MessageToast', () => {
  it('shows the message and applies the visible class', () => {
    const { element, classes } = createElement();
    const toast = new MessageToast(element);

    toast.show('森に入った');

    expect(element.textContent).toBe('森に入った');
    expect(classes.has('visible')).toBe(true);
    toast.dispose();
  });

  it('hides the message after 4,200 milliseconds', () => {
    vi.useFakeTimers();
    const { element, classes } = createElement();
    const toast = new MessageToast(element);

    toast.show('保存しました');
    vi.advanceTimersByTime(4_199);
    expect(classes.has('visible')).toBe(true);

    vi.advanceTimersByTime(1);
    expect(classes.has('visible')).toBe(false);
  });

  it('restarts the timeout when a new message is shown', () => {
    vi.useFakeTimers();
    const { element, classes } = createElement();
    const toast = new MessageToast(element);

    toast.show('最初のメッセージ');
    vi.advanceTimersByTime(3_000);
    toast.show('次のメッセージ');

    expect(element.textContent).toBe('次のメッセージ');
    vi.advanceTimersByTime(4_199);
    expect(classes.has('visible')).toBe(true);

    vi.advanceTimersByTime(1);
    expect(classes.has('visible')).toBe(false);
  });

  it('dispose clears the timer and hides immediately', () => {
    vi.useFakeTimers();
    const { element, classes, remove } = createElement();
    const toast = new MessageToast(element);

    toast.show('一時メッセージ');
    toast.dispose();
    const removeCallsAfterDispose = remove.mock.calls.length;
    vi.advanceTimersByTime(4_200);

    expect(classes.has('visible')).toBe(false);
    expect(remove).toHaveBeenCalledTimes(removeCallsAfterDispose);
  });

  it('dispose is idempotent', () => {
    const { element, remove } = createElement();
    const toast = new MessageToast(element);

    toast.show('終了');
    toast.dispose();
    const removeCallsAfterFirstDispose = remove.mock.calls.length;
    toast.dispose();

    expect(remove).toHaveBeenCalledTimes(removeCallsAfterFirstDispose);
  });

  it('ignores show calls after disposal', () => {
    vi.useFakeTimers();
    const { element, classes } = createElement();
    const toast = new MessageToast(element);

    toast.dispose();
    toast.show('表示してはいけない');

    expect(element.textContent).toBe('');
    expect(classes.has('visible')).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});
