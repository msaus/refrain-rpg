import type { DialogueLine } from './dialogue-line';
export type { DialogueLine } from './dialogue-line';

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

export { OPENING_DIALOGUE_LINES } from './opening-lines';
