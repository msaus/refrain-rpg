# Village Resident Animation Mode — Implementation Plan

Date: 2027-01-02
Issue: #397
Spec: `docs/superpowers/specs/2027-01-02-village-resident-animation-mode-design.md`

## Global constraints

- Preserve the existing behavior exactly: movement threshold `0.035`, non-Leon run threshold `0.85`, Leon cadence `Math.sin(time * 0.42) > 0.15`, and run → walk → idle fallback.
- Keep Three.js action transitions, mixer updates and lifecycle in `src/main.ts`.
- Do not change movement speed sampling or frame timing.
- Use public feature entry points only.
- TDD is mandatory: test-only RED checkpoint first, then production implementation and GREEN verification.

## Task 1 — Extract resident animation-mode policy

1. Add `src/game/world/residents/animation-mode.test.ts` first. Cover:
   - idle at and below the movement threshold;
   - walk for moving residents below the run threshold;
   - run for non-Leon residents above the run threshold; application fallback handles missing clips;
   - Leon's deterministic cadence and its independence from speed above the movement threshold;
2. Run the focused test and confirm the expected RED caused by the missing export/function.
3. Add `src/game/world/residents/animation-mode.ts` with a pure policy and explicit input/output types.
4. Export the function/types from `src/game/world/residents/index.ts` and `src/game/world/index.ts`; include the module in the architecture test's pure-module allowlist.
5. Replace the inline selection branch in `src/main.ts` with the desired mode, keeping clip-availability fallback and all action transition/mixer code in the application adapter.
6. Run the focused test, full unit suite, typecheck and production build.

## Verification

- Focused policy test: RED before implementation, GREEN afterward.
- Full `npm test`.
- `npm run typecheck`.
- `npm run build`.
- Exact-head GitHub Actions CI and same-head Cloudflare Preview.
- Inspect changed files and PR comments; validate and resolve any genuine review findings.

## Review

Perform a separate Critical / Important / Minor self-review if no reviewer subagent is available. Do not claim a subagent review when no such tool is exposed. Do not merge with Critical/Important findings, unresolved review threads or failing required checks.
