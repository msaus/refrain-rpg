# Village Resident Animation Mode — Design

Date: 2027-01-02
Issue: #397

## Intent

Move the resident animation-mode decision out of the Three.js frame loop and into the World Residents domain feature. This makes the resident behavior policy independently testable while keeping rendering and resource lifecycle concerns in the application composition root.

## Current behavior

The `residentAnimators.forEach` block in `src/main.ts` samples measured movement speed and selects an existing animation action:
- At speed `<= 0.035`, select Idle.
- Above that threshold, non-Leon residents select Run only when speed is `> 0.85` and a Run clip exists; otherwise select Walk, falling back to Idle when Walk is unavailable.
- The Leon village showcase uses `Math.sin(time * 0.42) > 0.15` to alternate Run and Walk deterministically, independent of measured speed, but only while above the movement threshold.
- When Run is requested but absent, use Walk then Idle.

The selected action is then transitioned with the existing reset, enable, repeat-loop, fade-in, fade-out and active-action assignment. Each mixer is updated once per frame.

## Approaches considered

1. **Pure resident policy (chosen):** extract only the mode decision into `src/game/world/residents`. This follows the existing placement of patrol and profession-gesture rules, keeps the API deterministic, and does not introduce Three.js dependencies.
2. **Three.js animation service in the application layer:** move action selection and mixer transitions together into an application service. Rejected for this slice because it would mix a pure resident rule with rendering lifecycle and increase the change surface.
3. **Keep the logic in main.ts:** no behavior risk, but leaves a resident-specific domain decision embedded in the 2,900-line composition root and without focused unit coverage.

## Design

Add `selectVillageResidentAnimationMode` and its input/output types in the Residents feature. Inputs are resident ID, measured speed and elapsed animation time. Output is the desired `'idle' | 'walk' | 'run'` mode. Clip availability is an application/asset concern, so `main.ts` resolves a missing Run to Walk and then Idle, and a missing Walk to Idle.

The function preserves the exact existing thresholds and Leon cadence. `main.ts` resolves the desired mode against available `AnimationAction` handles, preserving the existing Run → Walk → Idle and Walk → Idle fallback. Action transitions, fade durations, mixer updates and disposal remain application-owned and unchanged.

## Goals

- Keep resident animation selection deterministic and independently testable.
- Preserve existing gameplay and visual behavior exactly.
- Keep the domain policy free of Three.js and browser dependencies.

## Non-goals

- Changing animation thresholds, cadence, clip selection, animation assets or movement sampling.
- Moving Three.js mixers/actions into the domain.
- Introducing a generic animation framework or changing party character locomotion.

## Constraints

- TDD: add and run a failing policy test before production implementation.
- Export through Residents and World public entry points; consumers must not deep-import feature internals.
- Update only the resident selection branch in `main.ts`.
- Keep all unrelated changes out of the branch.
