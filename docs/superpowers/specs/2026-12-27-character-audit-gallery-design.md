# Character Audit Gallery Design

Date: 2026-12-27  
Tracking: [Issue #113](https://github.com/msaus/refrain-rpg/issues/113), [PR #114](https://github.com/msaus/refrain-rpg/pull/114)

## Purpose

Turn the existing seven-character gallery into a practical visual-acceptance workspace. A reviewer must be able to inspect each bundled party asset at a useful size, from multiple directions, and through the available humanoid animation clips. The gallery is a QA tool, not a new gameplay system.

## Existing behavior and constraints

- The current gallery moves all seven party actors into a shared lineup. On desktop and especially on phone-sized screens, this makes individual details too small to inspect.
- Party IDs and intended display order are defined by `PLAYABLE_CHARACTER_ORDER` in `src/game/character-designs.ts`.
- Humanoid animation names are represented by `CharacterMotion`: `idle`, `walk`, `run`, `attack`, `hurt`, and `victory`.
- Gear is a static mechanical model and has no animation controller. Do not present humanoid animation controls as available for Gear.
- Preserve the current GLB assets, loading pipeline, gameplay actor instances, and historical source assets. Do not generate or replace models as part of this feature.
- Opening and closing the gallery must remain reversible: restore each actor's original position, rotation, and visibility, and return to the gameplay camera behavior.

## Experience

### Selected-character stage

- Show exactly one selected party character in the 3D stage at a time.
- Default selection is Leon.
- Selection controls show all seven characters in the canonical order and use the Japanese display names from the existing design definitions.
- The selected model is framed large enough to inspect its face, silhouette, costume, and signature equipment on both desktop and mobile.
- Show the selected character's name, role, and a concise status for model loading/failure. Do not imply visual approval merely because the model loaded.

### Direction controls

Provide four explicit view presets:
- Front
- Right side
- Back
- Left side

Each preset changes the viewing direction around the selected actor without changing the actor's gameplay transform. The camera remains aimed at the model's body, with enough framing margin to avoid clipping tall characters and equipment.

### Animation controls

For the six humanoid characters, provide:
- Idle
- Walk
- Run
- Attack
- Damage (maps to runtime motion `hurt`)
- Victory

Use the existing `CharacterAnimationController.play(motion)` API. These are deliberate review previews, not movement-driven locomotion. A one-shot motion may naturally return to Idle using the existing controller behavior. For Gear, disable or hide the animation selector and explain that it is a static mechanical asset.

If a selected humanoid does not contain a requested clip, the UI must not claim that clip is playing. Use the existing runtime's fallback behavior only if it is clearly surfaced; otherwise disable unavailable choices based on the controller's available motions.

### Diagnostic context

Show loading/error status and existing model diagnostics where available, such as normalized model height and ground gap. Diagnostics are informational and must not be represented as visual pass/fail decisions. The gallery must preserve the distinction between technical load success and visual acceptance.

## Responsive behavior

- Desktop: center a large model stage, with character selection and controls arranged around or below it.
- Mobile/iPhone viewport: keep the model as the primary visual element; controls wrap into touch-sized rows and remain reachable without covering the character's face or equipment.
- Respect safe-area insets and allow the panel controls to scroll when the viewport is short.
- Avoid rendering all seven full-resolution models simultaneously in the inspection stage; switch the selected actor to reduce GPU/memory pressure.

## State lifecycle and accessibility

- Opening the gallery releases movement inputs and suspends gameplay camera/follower adjustments that would interfere with the preview.
- Changing selection, view, or animation affects only the gallery preview.
- Closing the gallery restores saved actor transforms and visibility and resumes normal gameplay behavior.
- Keep the close button, character choices, view presets, and animation choices as semantic buttons with accessible names and selected/pressed state.
- Escape closes the gallery; focus should remain usable with keyboard navigation.
- Do not alter story progression, save data, party membership, or combat state.

## Evidence and acceptance

- Playwright should verify selection, four view presets, humanoid animation choices, Gear's disabled animation controls, close/restore behavior, and responsive layout.
- Capture individual character evidence at a useful size, not only a seven-character group image. Include a front-facing still for each of the seven and additional angle/animation captures sufficient to diagnose visible issues.
- Desktop Chromium and mobile WebKit emulation are automated evidence only. Physical iPhone Safari review remains a separate gate.
- Compare each model against its existing turnaround reference and signature-geometry notes. Record visual pass/fail per character in Issue #113; do not infer approval from screenshots existing or tests passing.

## Non-goals

- No new Meshy/Tripo generation, paid credit use, asset replacement, or deletion of historical source assets.
- No character redesign or changes to the approved visual bible.
- No new gameplay camera, party, combat, or save-system behavior.
- No claim of final visual approval without a human comparison against the approved references.
