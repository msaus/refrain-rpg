# Chapter 5 — 崩壊した未来・最後の発電所

## Intent
Enter a collapsed future where the remaining survivors live among ruined infrastructure. Make Gear's mechanical nature and protective purpose central, restore a failing power network, and reveal the first concrete evidence that the time-gate catastrophe can be prevented.

## Narrative constraints
- Preserve Chapters 1–4 and all old save formats.
- Gear is a constructed life-form who protects the remaining settlement; do not portray Gear as a generic robot villager.
- The survivors are distinct people with different silhouettes and clothing, not recolors of existing NPCs.
- Keep the Queen/Celia mystery unresolved, but show the consequences of the time-gate collapse.

## Chapter flow
1. After Chapter 4, use the village time ring to enter a collapsed future settlement.
2. Meet the survivor leader and learn that the district's power network is failing.
3. Find Gear protecting the settlement. Gear chooses to join the party after the player promises to restore the central generator.
4. Activate three unique power cells distributed across the ruined district; persist progress in the save.
5. Defeat the runaway control machine using the existing telegraphed battle loop. Gear's repair pulse restores party HP and damages the machine.
6. Restart the central generator and recover a warning about a future time-gate overload.
7. Return through the time ring to the knight-era village and complete Chapter 5.

## Map and state
- Add MapId 'collapsed' with isolated world-space bounds.
- Add `powerCells` as a three-bit mask (0–7), default 0 for old saves.
- Chapter stages 29–36 represent entry, survivor leader, Gear recruitment, power cells, machine boss, generator restart, return, and completion.
- Gear appears as an NPC before joining and follows the party after stage 31.
- Existing Asha and Rize followers remain active.

## World design
- Ruined high-rise shells, cracked concrete, collapsed transit bridges, exposed cables, rusted pipes, ash, and contaminated pools.
- Muted iron, ash grey, oxidized orange, and emergency cyan lighting; visually distinct from the lush primitive valley and canal city.
- Three power cells glow with distinct colors and have recognizable silhouettes.
- The runaway machine is a large, asymmetrical industrial war machine, distinct from the archive sentinel.

## Combat
- Add Gear's repair pulse: 6 MP, restore 20 HP (capped at max), and deal 32 damage.
- Reuse the enemy telegraph cycle; the boss has a separate HP pool.
- Do not apply enemy retaliation after its defeat.

## Acceptance
- Unit tests cover collapsed map bounds, legacy save defaults, map/save roundtrip, invalid IDs, powerCells clamping, unique cell activation, duplicate protection, and completion.
- Playwright covers the complete Chapter 5 path including Gear recruitment, all cells, Gear's battle skill, generator restart, and return.
- Typecheck, unit tests, production build, and Chromium/WebKit E2E pass.
- Existing maps, followers, and saves remain compatible.