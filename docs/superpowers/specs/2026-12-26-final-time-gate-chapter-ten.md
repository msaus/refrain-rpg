# Chapter 10 — 最後の時環・時の選択

## Intent
Deliver the final chapter and both endings. Confront the Conductor at the original time gate, understand that it is the first failed attempt to preserve every life by freezing time, and let the party choose whether time should continue to flow or be held in one perfect moment.

## Narrative constraints
- Preserve Chapters 1–9 and all previous saves.
- The Conductor is not a random evil force; it is a temporal intelligence formed from the Queen's first failed experiment and the accumulated memories of erased timelines.
- Its goal is to prevent loss by collapsing all eras into one unchanging moment. The party rejects the premise that a life without change is truly preserved.
- Provide two distinct endings: Flow (restore the eras and accept change) and Stillness (preserve one moment at the cost of the future). Neither ending should be presented as a joke or a trivial choice.

## Chapter flow
1. Enter the original time gate through the village portal.
2. Meet the Conductor and hear its reasoning before the final battle.
3. Activate three unique origin locks around the gate to stabilize the arena.
4. Defeat the Conductor in its final phase-shifting form using the full party.
5. Activate the original time core and reveal the complete origin of the Queen's experiment and Celia's pendant.
6. Present a two-choice ending: restore the flow of time, or hold the world in one moment.
7. Return to the knight-era village and complete Chapter 10 with the selected ending persisted in the save.

## Map and state
- Add MapId 'origin-gate' with isolated world-space bounds.
- Add `finalLocks` as a three-bit mask (0–7), default 0 for old saves.
- Add `endingChoice` as `flow`, `still`, or null; default null for old saves.
- Chapter stages 69–76 represent entry, Conductor, locks, boss, core, choice, return, and completion.
- Preserve all previous progress fields and companion followers.

## World design
- A monumental original time gate floating above a starless void, with fractured clock rings, suspended stone platforms, memory streams, and remnants of every previous era.
- Palette combines deep indigo, white-gold, and bright cyan; keep a clear navigable floor for mobile movement.
- Three origin locks are distinct and color-coded.
- The Conductor's final form is a large, abstract temporal entity with orbiting clock hands and memory fragments, visually distinct from the Herald.

## Combat
- Reuse the existing telegraph system and party skills.
- Boss has its own HP pool and three visual phases based on remaining HP.
- No enemy retaliation after defeat.

## Endings
- Flow: restore the six eras as separate but connected histories. The party returns to the village, Celia keeps the time-key fragment, and the Conductor's memories are allowed to disperse rather than be erased.
- Stillness: preserve the party together in a single moment. The world remains beautiful and safe, but no one can grow or choose a different future. The ending must communicate this cost honestly.
- Persist the selected ending in the save and display it after returning to the village.

## Acceptance
- Unit tests cover origin-gate bounds, legacy defaults, map/save roundtrip, invalid IDs, finalLocks clamping, endingChoice validation, and unique lock activation.
- Playwright covers the complete final chapter and each ending choice.
- Typecheck, unit tests, production build, Chromium/WebKit E2E pass.
- Existing chapters, saves, and mobile controls remain compatible.