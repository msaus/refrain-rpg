# Chapter 3 — 原始の世界・失われた水源

## Intent
Advance the playable story into the primitive era. Build a distinct jungle-and-tribal settlement map, introduce Asha as a recruitable companion, and complete a short environmental restoration quest.

## Narrative constraints
- Preserve the first two chapters and all existing save data.
- Asha is an independent hunter and tribe member, not a generic villager reskin.
- The tribe and its culture must have a distinct visual identity from the knight-era village.
- The water-source problem is solved through exploration and cooperation, not by a simple dialogue-only flag.
- Do not explain the Queen/Celia mystery yet; the water shrine only reveals that the same time-energy signature predates the kingdom.

## Chapter flow
1. After the Chapter 2 return to the village (stage 14), interact with the time ring to travel to the primitive era.
2. Meet the tribal elder at the settlement; learn that the source spring has stopped and the valley is drying.
3. Meet Asha, who agrees to guide the party to the source after the player helps restore the ancient water mechanism.
4. Activate three distinct water runestones around the valley. Persist the number activated in the save.
5. Defeat the corrupted spring guardian using the existing telegraphed battle loop.
6. Interact with the spring core to restore the water. Asha joins the party and the chapter is completed.
7. Return through the time ring to the knight-era village. The primitive map and chapter progress remain saved.

## Map and state
- Add MapId 'primitive' with world-space bounds separated from the village and royal ruins.
- Add `waterRunes` three-bit mask (0–7), one bit per unique runestone, default 0 for old saves.
- Chapter stages 14–20 represent portal entry, tribal elder, Asha recruitment, runestones, guardian, spring restoration, and return.
- Legacy saves without mapId/waterRunes remain valid and default to village / zero.
- Asha is visible as an NPC before recruitment and follows the party after joining.

## World design
- Dense tropical canopy, large broadleaf plants, stone paths, woven shelters, carved standing stones, shallow water channels, and a bright spring cavern.
- Use unique color/material palette: deep jade, warm ochre, river turquoise, and sunlit limestone. Avoid reusing the royal ruins' stone/bronze visual language.
- The map must be readable on a phone: landmarks have strong silhouettes and the interactable runestones glow distinctly.

## Battle
- Use a distinct corrupted spring guardian with a separate HP pool and existing intent system.
- Reuse current Leon/Celia/Gran actions and telegraphed attacks; Asha is present in the scene as a companion but does not require a new skill UI in this slice.
- On enemy defeat, do not apply a final retaliation.

## Acceptance
- Unit tests cover primitive map bounds, save round-trip, legacy defaults, invalid map IDs, and water rune progress clamping.
- Playwright covers entering the primitive era, recruiting Asha, activating all three runestones, defeating the guardian, restoring the spring, and returning to the village.
- Typecheck, unit tests, production build, and Chromium/WebKit E2E pass.
- The primitive map is visually distinct, and all Chapter 1/2 assets remain isolated and visible only on their own maps.