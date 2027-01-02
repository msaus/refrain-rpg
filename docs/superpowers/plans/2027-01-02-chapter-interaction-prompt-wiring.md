# Chapter Interaction Prompt Wiring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Route the in-game interaction prompt through the existing Chapter Interaction policy instead of duplicating its priority chain in `main.ts`.

**Architecture:** Reuse the pure `resolveInteractionPrompt` query exported by `src/app/world/chapter-interaction/index.ts`. Keep world-space observations and DOM mutation in `updateInteractLabel()`; change only the policy call.

**Tech Stack:** TypeScript, Vitest, GitHub Actions, Three.js.

**Spec:** `docs/superpowers/specs/2027-01-02-chapter-interaction-prompt-design.md`

## Global Constraints

- Preserve priority: elder → Rize → king → Gran → nearest resident → generic fallback.
- Preserve exact strings and the current empty-resident-name behavior.
- Keep distance thresholds (3.8, 4.2, 4.5, 4.5) and stage gates unchanged.
- Keep nearest-resident lookup and DOM assignment in `main.ts`.
- Add no dependency, registry, class, service or new runtime abstraction.
- Do not integrate other outstanding `main.ts` DDD work in this PR.

## Review Focus

- All four nearby flags true: elder remains the selected prompt.
- Named targets outrank residents.
- `residentName: ''` remains a resident prompt, not generic fallback.
- No resident remains the generic `調べる` prompt.
- The exact position and stage gates remain in the composition root.

---

### Task 1: Reconfirm the existing RED/GREEN contract

**Files:**
- Verify: `src/app/world/chapter-interaction/interaction-prompt.test.ts`
- Verify: `src/app/world/chapter-interaction/index.ts`

- [ ] Confirm the tests pin all six prompt paths, priority and empty-name behavior.
- [ ] Confirm tests import the function through the public entry.
- [ ] Treat these tests as the established contract from the prior TDD extraction; do not create a redundant source-text test.

### Task 2: Wire the composition root

**Files:**
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: `resolveInteractionPrompt(input: InteractionPromptInput): string` from `./app/world/chapter-interaction`.
- Retains: `hero.position` reads, the four proximity booleans, resident lookup and `interactionLabelElement.textContent`.

- [ ] Import `resolveInteractionPrompt` from the public Chapter Interaction entry.
- [ ] Pass `elder`, `rize`, `king`, and `gran` proximity flags plus the resident name (or `null`) to the resolver.
- [ ] Replace only the local nested conditional with the resolver result.
- [ ] Run focused Chapter Interaction tests, the full unit suite, typecheck and production build through exact-HEAD CI.
- [ ] Verify same-HEAD Cloudflare Preview, review threads and mergeability before merge.
- [ ] Update Issue #371 with the implementation and verification evidence.
