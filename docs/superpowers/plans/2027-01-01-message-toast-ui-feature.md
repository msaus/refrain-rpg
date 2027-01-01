# MessageToast UI Feature Boundary Implementation Plan

> **For agentic workers:** Execute in order using the Superpowers executing-plans, test-driven-development, and verification-before-completion workflows.

**Goal:** Move the existing MessageToast UI component and its tests behind a public feature entry point without changing behavior.

**Architecture:** The UI feature owns transient toast presentation and its private auto-hide timeout. Application code continues to select messages, provide DOM elements, register the instance with `worldLifecycle`, and trigger `show(message)`.

**Tech Stack:** TypeScript, Vitest, existing architecture dependency-boundary helpers, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-01-message-toast-ui-feature-design.md`

## Global constraints

- Preserve the 4,200 ms timeout and restart semantics.
- Preserve visible-class/text updates and all disposal behavior.
- Keep message selection, DOM lookup/composition, and lifecycle ownership in the application layer.
- Do not add timer abstractions, dependencies, or extra UI controllers.
- Link all work to Issue #308 and implementation PR #310; PR #309 was the superseded docs-only planning PR.
- Do not modify the current MessageToast implementation before the expected TDD RED is observed.

## Task 1 — Architecture contract (TDD RED)

Files:
- Modify `src/architecture/dependency-boundaries.test.ts`
- Existing implementation: `src/ui/message-toast.ts`
- Existing test: `src/ui/message-toast.test.ts`
- Consumers: `src/main.ts`, `src/app/composition/create-game-ui.ts`

Steps:
1. Inspect both consumer imports and existing feature-entrypoint test helpers on the current main base.
2. Register `src/ui/message-toast/index.ts` in the feature-entrypoint list.
3. Assert the `main.ts` import `./ui/message-toast` and `create-game-ui.ts` import `../../ui/message-toast` both resolve to the public `index.ts`.
4. Assert neither consumer imports the internal `message-toast/message-toast` implementation path.
5. Run the architecture test through GitHub Actions.
6. Confirm RED is specifically due to the two old root-level module paths resolving before the new directory entry point. Do not modify production source until this evidence is recorded.

## Task 2 — Move implementation and tests (GREEN)

Files:
- Move `src/ui/message-toast.ts` → `src/ui/message-toast/message-toast.ts`
- Move `src/ui/message-toast.test.ts` → `src/ui/message-toast/message-toast.test.ts`
- Create `src/ui/message-toast/index.ts`
- Keep both consumers unchanged unless module-resolution evidence requires a narrow import adjustment.

Steps:
1. Move the implementation and test into the feature folder; preserve their Git blob SHAs where no code adjustment is needed.
2. Add the public barrel exporting `MessageToast` and type `MessageToastElement`.
3. Delete both legacy root-level files; verify Git recognizes them as renames, not copies.
4. Confirm both consumer imports resolve to `index.ts`.
5. Keep the existing `worldLifecycle.register(messageToast)` call and ordering unchanged.

## Task 3 — Full verification and review

1. Search for every `MessageToast` / `MessageToastElement` import and stale old path, including `main.ts` and `src/app/composition/create-game-ui.ts`.
2. Verify all six existing toast tests pass without edits, including fake-timer timing assertions.
3. Verify architecture test, typecheck, full unit suite, production build, Chromium Desktop, WebKit Mobile, and relevant visual checks.
4. Verify Cloudflare Preview corresponds to the exact final HEAD.
5. Perform Superpowers self-review; classify Critical / Important / Minor and validate each finding.
6. Resolve all valid review threads.
7. Merge only when exact-head CI is fully green, preview is deployed for that HEAD, PR is mergeable, and no unresolved threads remain.
8. Update Issue #308, Issue #125, and this plan with exact evidence.

## Completion criteria

- MessageToast has one public UI feature entry point.
- Both external consumers resolve through the public entry point rather than implementation paths.
- Existing timer, visibility, and disposal behavior remains unchanged.
- Message choice, DOM composition, and lifecycle registration remain application-owned.
- Required CI and review gates pass.


## 2027-01-01 progress

- Task 1 (architecture RED) completed on checkpoint commit `28852c08d94596471fe289ebb90532493adbd593`.
- RED run `#53147680893` failed only the two intended resolution assertions: both external consumers resolved the legacy `src/ui/message-toast.ts` instead of the expected directory `index.ts`. The suite reported 439 passed / 2 failed.
- Task 2 (GREEN move) completed on the active branch. The implementation and focused test were moved without content edits; original blob SHAs remain `760f51a52797f9f6dd5767fef0a4b38f97f44992` and `a94a8f66f73cdd9f6a6fba90af3bc2f254846aa2`. GitHub identifies both as 100% similarity renames and the old root paths are absent.
- Added `src/ui/message-toast/index.ts` exporting `MessageToast` and `MessageToastElement`. Both existing consumers keep their original import specifiers; TypeScript module resolution now selects the public index.
- The plan's active PR reference is Issue #308 / PR #310; #309 is only the superseded docs-only planning predecessor.
- Source move + barrel were committed on `c756234673e7970b3f68c65e11a992719689092a`; the active plan PR-number correction followed on `e2c300c5fe0685e4561f705cc6bf9a5d4630ccc2`.
- A progress-only entry was recorded on commit `ab4e06e7c6d6fd081beeb01863645c01fb529007`; subsequent docs-only progress commits may advance the branch without changing source.
- Run `#53148084053` for `01d32effad2213e6680bd69574594e60af5e47af` confirmed TypeScript/unit/build and Playwright image build success; E2E and visual jobs were queued when checked.
- Run `#53148508378` was created for `ab4e06e7c6d6fd081beeb01863645c01fb529007`; it was queued at `Detect relevant changes` at the time of inspection. No GREEN result is inferred for later commits.
- Cloudflare Preview `https://f560864a-refrain-rpg.mspipi.workers.dev` is deployed for `01d32effad2213e6680bd69574594e60af5e47af`. A separate preview for each later head must be checked before merging.
- Review threads: zero unresolved. The Minor PR-number thread was corrected and resolved.
- Do not merge until all exact-head CI jobs and the final-head Cloudflare Preview are verified.
