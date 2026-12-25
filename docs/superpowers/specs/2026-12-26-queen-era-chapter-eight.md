# Chapter 8 — 王妃の時代・失われた誓約

## Intent
Return to the Queen's own era and uncover the personal origin of the time-gate research. Show the Queen as a real person with a moral conflict, connect Celia's pendant to the original time key, and deepen the party's reason to stop the Conductor.

## Narrative constraints
- Preserve Chapters 1–7 and all existing saves.
- The Queen is not a simple villain; she tried to prevent a catastrophe and made a costly choice.
- Celia's pendant is revealed as a derivative of the Queen's original time key. Do not fully reveal the Queen/Celia relationship or the final sacrifice yet.
- The Conductor's identity remains unknown.

## Chapter flow
1. Enter the Queen's era through the village time ring.
2. Meet the royal archivist, who explains that the Queen sealed her personal memories in three oath seals.
3. Meet the Queen's memory echo and learn that the first time gate was created to save people from an approaching disaster.
4. Activate three unique oath seals in the palace garden and observatory.
5. Defeat the Oath Guardian that protects the Queen's final memory.
6. Restore the memory and learn that the Queen's time key was split into several pieces, one of which became Celia's pendant.
7. Return through the time gate to the knight-era village and complete Chapter 8.

## Map and state
- Add MapId 'queen-era' with isolated world-space bounds.
- Add `queenSeals` as a three-bit mask (0–7), default 0 for old saves.
- Chapter stages 53–60 represent entry, archivist, Queen echo, oath seals, guardian, memory, return, completion.
- Use a separate Queen echo model; do not mutate the current King/NPC model.
- Preserve all previous map IDs and progress fields.

## World design
- Royal garden, white marble palace terrace, rose courtyard, observatory dome, reflecting pool, and ceremonial time gate.
- Warm ivory, muted gold, deep blue, and rose accents; more organic and ceremonial than the industrial civilization city.
- Three oath seals have distinct icons and color-coded effects.
- Oath Guardian is a ceremonial armored construct, distinct from the previous sentinels.

## Combat
- Reuse the current enemy telegraph system and party skills.
- Boss has its own HP and is defeated without a final retaliation.

## Acceptance
- Unit tests cover Queen-era bounds, legacy defaults, map/save roundtrip, invalid IDs, queenSeals clamping, and unique oath-seal activation.
- Playwright covers entry, archivist, Queen echo, all seals, guardian battle, memory restoration, and return.
- Typecheck, unit tests, production build, Chromium/WebKit E2E pass.