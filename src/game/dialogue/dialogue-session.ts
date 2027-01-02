import type { DialogueLine } from './dialogue-line';

export type DialogueSession = {
  lines: DialogueLine[];
  index: number;
};

export function beginDialogue(lines: DialogueLine[]): DialogueSession | null {
  if (lines.length === 0) return null;
  return { lines: lines.map((line) => ({ ...line })), index: 0 };
}

export function advanceDialogue(session: DialogueSession): DialogueSession | null {
  if (session.index + 1 >= session.lines.length) return null;
  return { ...session, index: session.index + 1 };
}

export class DialogueSessionController {
  private session: DialogueSession | null = null;

  get current(): DialogueSession | null {
    return this.session;
  }

  get isActive(): boolean {
    return this.session !== null;
  }

  start(lines: DialogueLine[]): DialogueSession | null {
    this.session = beginDialogue(lines);
    return this.session;
  }

  advance(): DialogueSession | null {
    if (!this.session) return null;
    this.session = advanceDialogue(this.session);
    return this.session;
  }

  clear(): void {
    this.session = null;
  }
}
