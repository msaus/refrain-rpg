# Chapter 9 — 時代融合・重なる世界

## Intent
Enter the convergence zone where fragments of every era overlap. Resolve the mystery of Celia's temporal memory, reveal that she is an echo created when the Queen's time key fractured, and confront the Conductor's first physical herald.

## Narrative constraints
- Preserve Chapters 1–8 and all save compatibility.
- Celia is not simply the Queen reborn; she is a distinct person whose memories were split and shaped by the broken time key.
- The Conductor remains a separate antagonist. The Herald is its agent, not the Conductor itself.
- The final sacrifice and ultimate resolution remain for Chapter 10.

## Chapter flow
1. Enter the convergence zone through the village time ring. Fragments of the village, forest, canal city, ruined future, and palace appear in one unstable landscape.
2. Meet Celia's memory echo, which explains that Celia's pendant contains a living fragment of the Queen's time key.
3. Recover three convergence fragments by stabilizing three overlapping era nodes.
4. Defeat the Conductor's Herald, a phase-shifting entity that changes its visible form during the battle.
5. Activate the convergence core and learn that the Conductor is preparing a final collapse at the original time gate.
6. Return to the knight-era village and complete Chapter 9, preparing for the final journey.

## Map and state
- Add MapId 'convergence' with isolated world-space bounds.
- Add `convergenceFragments` as a three-bit mask (0–7), default 0 for old saves.
- Chapter stages 61–68 represent entry, Celia echo, fragments, Herald, core, revelation, return, completion.
- All previously recruited companions remain visible and follow the player.
- Preserve all previous save fields.

## World design
- A seamless but fractured landscape blending village stonework, primitive forest roots, canal masonry, ruined machinery, orbital neon, and royal marble.
- Three floating/grounded era nodes with distinct color accents and local props.
- The Herald is a phase-shifting crystalline figure with three visible orbiting fragments; it is not a humanoid copy of the party.

## Combat
- Reuse the current telegraph system and all party skills.
- Herald has a separate HP pool and changes emissive color/rotation at health thresholds.
- Do not apply retaliation on defeat.

## Acceptance
- Unit tests cover convergence map bounds, legacy defaults, map/save roundtrip, invalid IDs, convergenceFragments clamping, and unique fragment activation.
- Playwright covers entry, Celia echo, all three nodes, Herald battle, core activation, revelation, and return.
- Typecheck, unit tests, production build, Chromium/WebKit E2E pass.