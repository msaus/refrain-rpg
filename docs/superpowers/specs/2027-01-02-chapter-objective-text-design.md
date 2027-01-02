# Chapter HUD Objective Text Ownership Design

Date: 2027-01-02
Issue: #363

## Intent

Move the nine authored HUD objective strings out of `src/main.ts` into the existing Chapter Interaction feature. Keep the words and stage mapping exact while leaving HUD rendering and state ownership in the application root.

## Current behavior

`updateHud()` indexes a nine-entry array by `state.chapterStage` and passes the selected string to `renderHudPanel`.

The Chapter Interaction feature also contains `guidanceMessages`, but those strings have a distinct context and are not identical to the HUD objective wording. For example, the HUD stage-4 string asks the player to approach and "謁見する", while the guidance message says to meet the king. They must remain separate.

## Selected design

Add a pure `getChapterObjective(chapterStage: number): string | undefined` query in `src/app/world/chapter-interaction/chapter-interaction.ts`.

It returns the exact current HUD objective string for stages 0–8. For any other numeric index it returns `undefined`, matching JavaScript array-index lookup behavior.

## Exact objective strings

0. `村長に近づいて「話す」`
1. `森の青白い結晶に近づいて「調べる」`
2. `遺跡の紫色の結晶に近づいて「調べる」`
3. `南の道にいるリゼに近づいて「話す」`
4. `東の王城前にいる王に近づいて「謁見する」`
5. `王都の鍛冶場にいるグランに近づいて「話す」`
6. `時環の前で3人の力を試そう`
7. `時環を調べて次の時代へ`
8. `第1章クリア`

## Ownership constraints

- Chapter Interaction owns the stage-indexed authored objective data and pure lookup.
- `main.ts` retains the current `state.chapterStage` read and calls the query.
- HUD rendering, DOM, state, progression, visibility, scene objects, interaction proximity, and animation remain with their current owners.
- Keep `guidanceMessages` unchanged and separate.
- No new framework or dependencies.

## Approaches considered

1. **Pure HUD objective lookup in Chapter Interaction — selected.** It reuses the current feature boundary and keeps the stage text out of the composition root.
2. Reuse `guidanceMessages` — rejected because the text differs and the context differs.
3. Move `updateHud()` wholesale — rejected because it would mix DOM/rendering and game-world state with application composition.

## Verification

- RED imports the missing `getChapterObjective` export from the existing public entry; exact-head CI should report TS2305 only.
- GREEN tests pin all nine strings and out-of-range values.
- Integration later replaces only the inline array lookup.
- Run typecheck, complete unit suite, production build and exact-head CI.
