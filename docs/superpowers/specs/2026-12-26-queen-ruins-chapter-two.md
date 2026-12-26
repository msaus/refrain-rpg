# Chapter 2 — 王妃の地下遺跡

## Intent
Extend the playable vertical slice beyond Chapter 1 with the first real dungeon and the next main-story chapter. The player enters the royal underground ruins, solves a three-seal sequence puzzle, defeats the sealed guardian, and discovers the Queen's warning recording.

## Narrative constraints
- Chapter 1 remains playable and its existing save data remains compatible.
- The Queen's mystery remains unresolved; the recording is only a warning and a clue.
- Celia is never framed as a princess, reincarnation, replacement, or copy of the Queen.
- Gran is a full party member and participates in the guardian battle.
- This chapter advances the main story but does not start the primitive era yet.

## Gameplay flow
1. After Chapter 1 clear (stage 8), interact with the time ring to enter the underground ruins map.
2. Explore the royal ruins and inspect the central altar to learn the seal order: Moon → Sun → Star.
3. Activate the three floor seals in that exact order. An incorrect seal resets the sequence and gives a readable hint.
4. Reach the guardian chamber and fight the Queen's sealed guardian.
5. After victory, inspect the recording crystal. The Queen warns that the time gate must not be opened and refers to a disturbance beneath the oldest era.
6. Mark Chapter 2 complete and leave the next era transition for Chapter 3 work.

## Map and state
- Add a persistent map identifier `royal-ruins` while retaining `village` as the default for legacy saves.
- Dungeon world bounds are separated from the village bounds; state positions remain world-space so existing distance/camera logic continues to work.
- Save data adds a small integer `ruinSeals` progress field (0–3). Missing values in old saves default to zero.
- Chapter stage values 9–14 represent dungeon entry, puzzle, guardian, recording, return, and completion.

## Puzzle
- Sequence: Moon, Sun, Star.
- Correct input advances progress; wrong input resets to zero.
- Re-entering the dungeon after saving preserves puzzle progress.
- Once complete, the seals stay active and the guardian chamber opens.

## Guardian encounter
- Reuse the existing battle action interface and enemy telegraph rules.
- Use a distinct stone/bronze guardian model and its own HP pool.
- Preserve Leon, Celia, and Gran's existing skill costs and actions.
- On defeat, do not apply a final enemy action.

## Acceptance
- Unit tests cover map-aware movement bounds, save compatibility, and puzzle order/reset/completion.
- Playwright covers the Chapter 1 → dungeon transition and the altar/puzzle/guardian/recording progression.
- Typecheck, unit tests, production build, and Chromium/WebKit E2E pass.
- The dungeon renders independently of the village without moving or hiding the existing village assets globally.
