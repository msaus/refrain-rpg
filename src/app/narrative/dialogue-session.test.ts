import { describe, expect, it } from 'vitest';
import { DialogueSessionController } from './dialogue-session';

describe('DialogueSessionController', () => {
  it('starts a copied session at the first line', () => {
    const controller = new DialogueSessionController();
    const lines = [
      { speaker: 'レオン', text: 'ここはどこだ？' },
      { speaker: 'セリア', text: '一緒に確かめよう。' }
    ];

    controller.start(lines);
    lines[0].text = 'changed';

    expect(controller.current?.index).toBe(0);
    expect(controller.current?.lines[0].text).toBe('ここはどこだ？');
    expect(controller.isActive).toBe(true);
  });

  it('keeps an empty dialogue inactive', () => {
    const controller = new DialogueSessionController();

    controller.start([]);

    expect(controller.current).toBeNull();
    expect(controller.isActive).toBe(false);
  });

  it('advances one line and becomes inactive after the final line', () => {
    const controller = new DialogueSessionController();
    controller.start([
      { speaker: 'レオン', text: '一つ目' },
      { speaker: 'セリア', text: '二つ目' }
    ]);

    expect(controller.advance()?.index).toBe(1);
    expect(controller.advance()).toBeNull();
    expect(controller.isActive).toBe(false);
  });

  it('clears an active session when the game is loaded', () => {
    const controller = new DialogueSessionController();
    controller.start([{ speaker: '村長', text: '森へ向かおう。' }]);

    controller.clear();

    expect(controller.current).toBeNull();
    expect(controller.isActive).toBe(false);
    expect(controller.advance()).toBeNull();
  });
});
