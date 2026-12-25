# Chapter 4 — 失われた文明・水路都市

## Intent
Advance the story into the civilization era. Build a visually distinct canal city and ancient archive, deepen Rize's connection to her home era, make her a persistent party companion, and recover a fragment of the original time-gate research.

## Narrative constraints
- Preserve Chapters 1–3 and their save compatibility.
- Rize was first encountered in the knight-era village as a displaced technician; Chapter 4 is her return home and full commitment to the party, not a contradictory first meeting.
- The Queen/Celia mystery remains unresolved. The archive only establishes that the time-energy signature existed before the Queen's era.
- Keep Rize's agency and expertise central to the chapter's solution.

## Chapter flow
1. After Chapter 3, interact with the village time ring to enter the civilization-era canal city.
2. Meet the city archivist and learn that the central archive has sealed itself after a power surge.
3. Find Rize in her former workshop district. She reveals she was displaced from this era and rejoins the active party.
4. Activate three unique archive data relays around the canal city. Persist their progress in the save.
5. Defeat the archive's mechanical sentinel using the existing telegraphed battle loop. Rize's electric burst skill is available during this encounter.
6. Activate the archive core and recover an incomplete research record about the first time gate.
7. Return through the time ring to the knight-era village and complete Chapter 4.

## Map and state
- Add MapId 'civilization' with world-space bounds separated from existing maps.
- Add `archiveData` as a three-bit mask (0–7), default 0 for old saves.
- Chapter stages 21–28 represent entry, archivist, Rize reunion, data relays, sentinel, archive core, return, and completion.
- Rize appears in the city before joining and follows the party after stage 23.
- Keep the existing `refrain-ch1` save key and all previous optional fields backward-compatible.

## World design
- Pale limestone canal banks, teal water, copper machinery, glass observatory domes, elevated bridges, and rotating waterwheels.
- The city should look technologically advanced compared with the primitive era, but clearly predate the ultra-future era.
- Three data relays have distinct silhouettes and colors and remain readable on narrow phone screens.
- The archive sentinel is mechanical and visually distinct from the stone guardian and spring beast.

## Combat
- Add Rize's electric burst as a distinct 6 MP skill dealing 50 damage in this Chapter 4 encounter.
- Keep Leon, Celia, Gran, and combo skills intact.
- Use the existing enemy telegraph cycle; the sentinel has its own HP pool.
- Do not apply an enemy retaliation after its defeat.

## Acceptance
- Unit tests cover civilization map bounds, legacy save defaults, map/save roundtrip, invalid map IDs, archiveData clamping, and unique relay activation.
- Playwright covers entry, archivist, Rize reunion, all relays, sentinel battle including Rize's skill, archive core, and return.
- Typecheck, unit tests, production build, and Chromium/WebKit E2E pass.
- Civilization assets remain isolated from village, ruins, and primitive maps.