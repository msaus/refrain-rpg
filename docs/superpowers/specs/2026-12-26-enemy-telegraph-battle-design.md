# Enemy Telegraph Battle Loop Design

## Intent
Make Chapter 1 encounters feel like turn-based RPG battles rather than fixed damage counters. The player should read the enemy's next move, choose an action, and see meaningful differences between attacking, healing, guarding, and interrupting.

## Goals
- Show the enemy's next action before the player chooses a party action.
- Resolve a predictable, repeatable enemy move sequence.
- Preserve existing party skills and the two current encounter types.
- Make Gran's guard skill mitigate damage and the party combo interrupt the enemy's current action.
- Keep combat logic deterministic and unit-testable outside the Three.js scene.
- Keep intent text accessible and readable on iPhone.

## Non-goals
- No new character, encounter, map, story chapter, inventory, or equipment system.
- No RNG or hidden critical-hit system.
- No player-defeat / game-over flow; current HP floor remains unchanged.
- No new 3D animation assets.

## Approaches
1. Keep fixed counter damage and only change the message. Rejected because player choices remain mostly cosmetic.
2. Put enemy intent, turn pattern, and damage resolution in a pure TypeScript module and keep Three.js effects/UI in main.ts. Chosen because it is deterministic, testable, and minimally coupled to rendering.
3. Build a full encounter framework with arbitrary enemy definitions, status effects, and multiple targets. Deferred because Chapter 1 only has one enemy.

## Battle rules
- Repeat a three-step intent cycle: Claw (8 base damage), Time Pulse (12), Rift Rush (16).
- Show the current intent before the player acts.
- Leon's slash and Seria's heal allow the intent to resolve normally.
- Gran's shield strike reduces the current intent damage to 25%, rounded down.
- The three-person combo interrupts the current intent and deals no enemy damage that turn.
- If the enemy survives, advance to the next intent and update the telegraph.
- If the enemy is defeated, do not resolve an enemy action or advance the turn.

## Constraints
- Continue using TypeScript, Vitest, Three.js, Vite, and the existing DOM HUD.
- Do not add runtime dependencies.
- Keep save data and character models compatible.
- Preserve chapter flow and battle HP/MP costs.

## Acceptance
- Unit tests cover the repeating intent cycle, base damage values, guard mitigation, combo interruption, and no retaliation on defeat.
- Existing unit tests, typecheck, build, and Playwright E2E pass.
- Intent updates at battle start and after each surviving enemy turn, and is hidden when combat ends.
