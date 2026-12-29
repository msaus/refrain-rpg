# Reusable Message Toast Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract transient message presentation into a reusable `MessageToast` component with safe lifecycle cleanup.

**Architecture:** A small UI class owns the message element presentation and one timeout. `main.ts` keeps its existing `showMessage` adapter and registers the component with the existing `SceneLifecycle`; game and message selection logic remain in the composition owner.

**Tech Stack:** TypeScript, Vitest fake timers, existing `SceneLifecycle`, Vite.

**Spec:** `docs/superpowers/specs/2026-12-30-reusable-message-toast-design.md`

## Global Constraints

- Preserve the existing `#message` element, `visible` class, and 4,200 ms auto-hide duration.
- Do not change HTML, CSS, Japanese copy, gameplay/story/battle state, or call-site timing.
- Do not add dependencies, a generic timer framework, or an event bus.
- Use the existing `SceneLifecycle.register()` disposal contract.

## Review Focus

- A second message replaces text and restarts the full 4,200 ms timeout.
- Disposal while visible removes the class immediately and cancels the timeout.
- Repeated disposal is safe and does not repeat cleanup.
- Calls after disposal do not revive the toast or schedule timers.
- Existing callers continue to reach the same presentation through `showMessage()`.

---

### Task 1: Add the MessageToast contract tests (RED)

**Files:**
- Create: `src/ui/message-toast.test.ts`
- Create later in Task 2: `src/ui/message-toast.ts`

**Interfaces:**
- Consumes: `MessageToast` and `MessageToastElement` from `./message-toast`.
- Produces: the behavior contract for Task 2.

- [ ] **Step 1: Write the failing tests**
  - `shows the message and applies the visible class`: assert text content and visible class.
  - `hides the message after 4,200 milliseconds`: assert visible at 4,199 ms and hidden at 4,200 ms.
  - `restarts the timeout when a new message is shown`: show a second message at 3,000 ms, assert it remains visible for a fresh 4,199 ms and hides at 4,200 ms.
  - `dispose clears the timer and hides immediately`: dispose while visible, advance timers, and assert the class remains absent with no later removal callback.
  - `dispose is idempotent`: call twice and assert cleanup is applied once.
  - `show after dispose is ignored`: assert no text/class/timer changes after disposal.

- [ ] **Step 2: Verify RED in exact-head PR CI**
  - Expected: TypeScript reports the missing `./message-toast` module (TS2307); the test file itself is discovered, and no unrelated test failure is introduced.

### Task 2: Implement and integrate the component (GREEN)

**Files:**
- Create: `src/ui/message-toast.ts`
- Modify: `src/main.ts`
- Test: `src/ui/message-toast.test.ts`

**Interfaces:**
- Consumes: the test contract from Task 1.
- Produces:
  - `MessageToastElement` with `textContent: string | null` and `classList.add/remove(token: string)`.
  - `MessageToast` with `constructor(element)`, `show(message: string)`, and `dispose()`.

- [ ] **Step 1: Implement the minimal class**
  - Store one timeout handle and a disposed flag.
  - On `show`, update text, add `visible`, clear the prior timeout, and schedule class removal at 4,200 ms.
  - On `dispose`, return if already disposed; otherwise mark disposed, clear the timeout, and remove `visible`.
  - Ignore `show` after disposal.

- [ ] **Step 2: Integrate in `main.ts`**
  - Import `MessageToast`.
  - Instantiate it once for `#message` immediately after `worldLifecycle` is created.
  - Register it with `worldLifecycle.register(messageToast)`.
  - Replace the current timer/DOM body of `showMessage` with `messageToast.show(message)`; keep every call site unchanged.

- [ ] **Step 3: Verify GREEN**
  - Run the complete `npm test` suite, `npm run typecheck`, and `npm run build` in CI.
  - Expected: all pass; no new dependency or HTML/CSS diff.

### Task 3: Review and release

**Files:**
- Review: all files changed by Tasks 1–2.

- [ ] **Step 1: Inspect the complete diff and verify only the intended files changed.**
- [ ] **Step 2: Run relevant Chromium Desktop and WebKit Mobile E2E plus required visual-review CI.**
- [ ] **Step 3: Self-review using the repository AI verification rules; report that this is author self-review if no independent reviewer is available.**
- [ ] **Step 4: Mark the PR ready only after all exact-head checks pass; merge only if the PR head is unchanged, all required CI is green, and no valid review findings remain.**
- [ ] **Step 5: Verify main push CI and production deployment for the merge SHA, then update Issue #125.**
