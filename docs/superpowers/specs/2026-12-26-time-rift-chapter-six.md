# Chapter 6 — 時空の裂け目・観測者

## Intent
Enter a surreal space between eras. Make Zelevan's knowledge of temporal mechanics central to stabilizing the rift, add a distinct time-control combat skill, and reveal that the time-gate catastrophe is being manipulated from outside the known eras.

## Narrative constraints
- Preserve Chapters 1–5 and all legacy saves.
- Zelevan is a reserved observer who understands the rift but has a personal reason for hiding what he knows.
- The chapter reveals clues but does not yet disclose the full Queen/Celia truth.
- The rift should feel physically unlike the previous natural, urban, or ruined maps.

## Chapter flow
1. After Chapter 5, use the village time ring to enter the temporal rift.
2. Meet the observer who explains that three temporal anchors have drifted out of phase.
3. Find Zelevan. He admits he has been tracking the party across eras and joins to stabilize the anchors.
4. Activate three unique temporal anchors around the fractured platform field; persist progress in the save.
5. Defeat the rift warden using the existing telegraphed battle loop. Zelevan's Time Bind deals damage and interrupts the current enemy action.
6. Activate the central time core and receive a warning that an unknown intelligence is pulling the eras toward one convergence point.
7. Return through the rift gate to the knight-era village and complete Chapter 6.

## Map and state
- Add MapId 'time-rift' with isolated world-space bounds.
- Add `riftAnchors` as a three-bit mask (0–7), default 0 for old saves.
- Chapter stages 37–44 represent entry, observer, Zelevan reunion, anchors, warden, time core, return, and completion.
- Zelevan appears before joining and follows the party after stage 39.
- Preserve all previous followers and save data.

## World design
- Floating fractured platforms, suspended clockwork rings, broken hourglass pillars, translucent bridges, purple/indigo fog, cyan and magenta energy streams.
- Three anchor structures with distinct silhouettes and colors.
- Rift warden is an abstract crystalline entity with floating shards, not a humanoid or mechanical boss.

## Combat
- Add Zelevan's Time Bind: 10 MP, 70 damage, interrupts the current enemy action.
- Use the existing enemy intent cycle and avoid final retaliation on defeat.
- Keep previous party skills and the enemy telegraph visible.

## Acceptance
- Unit tests cover time-rift bounds, legacy defaults, save roundtrip, invalid map IDs, riftAnchors clamping, and unique anchor activation.
- Playwright covers entry, observer, Zelevan recruitment, all anchors, warden battle using Time Bind, core activation, and return.
- Typecheck, unit tests, production build, Chromium/WebKit E2E pass.
- All previous maps, followers, and save formats remain compatible.