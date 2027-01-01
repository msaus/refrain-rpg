import { beginDialogue, advanceDialogue, type DialogueLine, type DialogueSession } from '../../../game/dialogue';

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
