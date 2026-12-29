# Reusable Message Toast Design

## Goal

Move transient in-game message presentation into a reusable, lifecycle-aware UI component while preserving the current user-visible behavior.

## Current behavior

`main.ts` currently owns `showMessage(message)`: it writes message text into `#message`, adds the `visible` class, clears the previous timeout, and removes `visible` after 4,200 ms. Calls come from exploration, battle, save/load, and runtime status paths, so all callers should continue to use one composition-level function.

## Design

Add `src/ui/message-toast.ts` with a `MessageToast` class. The class receives one element reference that exposes `textContent` and `classList.add/remove`; it does not query the DOM or import game state.

Public API:

- `new MessageToast(element: MessageToastElement)`
- `show(message: string): void`
- `dispose(): void`

The component owns only transient presentation and its timeout:
- `show` updates text, adds `visible`, cancels any previous timeout, and schedules removal after exactly 4,200 ms.
- A subsequent `show` restarts the full 4,200 ms display period.
- `dispose` is idempotent, cancels the active timeout, and removes `visible`.
- Calls to `show` after disposal are ignored.
- The component uses the platform timer APIs and has no timer abstraction or external dependency.

## Integration boundary

- Instantiate one `MessageToast` for the existing `#message` element after `worldLifecycle` is created.
- Register the instance with `worldLifecycle.register(messageToast)`, which already owns `dispose()` resources.
- Keep the existing `showMessage(message)` function as a thin adapter calling `messageToast.show(message)`. This preserves all existing call sites and keeps message selection in `main.ts`.
- Do not change HTML, CSS, message text, story/game/battle state, or any call-site timing.

## Tests and acceptance criteria

Use Vitest fake timers to prove:
1. Showing a message updates text and adds the visible class.
2. The message remains visible until 4,200 ms and then hides.
3. Showing a second message resets the timer and replaces the text.
4. Disposing clears the pending timer and hides immediately.
5. Disposal is idempotent.
6. Showing after disposal has no effect.

The full existing test suite, TypeScript check, production build, relevant Chromium/WebKit E2E, and visual-review CI must pass. No physical-device verification is implied by CI.

## Non-goals

- No global notification service, event bus, generic timer framework, queue, animation, or accessibility redesign.
- No HTML/CSS or copy changes.
- No unrelated lifecycle refactor.
