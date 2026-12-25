# Character Art Production Pipeline

This document is the production handoff for the seven original playable characters. Character identity takes priority over new gameplay features.

## Non-negotiable visual goals

- Every character must be identifiable by silhouette alone at thumbnail size.
- Do not differentiate characters by palette alone. Vary height, body width, head-to-body ratio, posture, hair shape, costume outline, equipment and idle pose.
- Preserve the established story identities. Seria is her own person, not a princess, reincarnation or replacement for the late queen. Do not add crowns or royal insignia to her design.
- Keep all designs original. Do not reproduce Chrono Trigger character shapes, costumes, weapons, logos or signature poses.
- Produce front, three-quarter, side and back references before final game meshes.
- Use one shared stylized rendering language across the cast, but preserve each character's unique proportions and construction.

## Seven-character visual targets

| Character | Silhouette and proportions | Face / head | Costume and signature equipment |
|---|---|---|---|
| Leon | Medium-tall, athletic, balanced proportions; asymmetric shoulder and diagonal chest line | Short dark swept hair | Dark blue future-made light armor repaired in the knight era; short trailing cloth; cyan one-handed sword |
| Seria | Tall and slender; long vertical hair and two rear cloth panels | Ash-pink long hair with two forward braids | Teal travel outfit, pale long sleeves, small time crystal and split-tip staff; no royal marks |
| Rize | Shortest human; compact, forward-leaning, tool-heavy silhouette | Pale aqua short bob; oversized single-eye goggle | Cropped work jacket, one heat gauntlet, square tool backpack and folding invention gun |
| Gran | Widest and heaviest; low centre of gravity, broad shoulders | Short black hair and trimmed beard | Blue-steel heavy armour, large shield and greatsword; preserve broad proportions |
| Gear | Non-human, squat and broad; spherical joints and oversized clamp arm | No human face or hair; horizontal cyan sensor | Patchwork metal plates, exposed circular chest core, rear cooling fins and cable details |
| Asha | Petite, athletic, low stance; asymmetrical fur shoulder and leg guards | High auburn ponytail and small forehead braid | Earth-red / deep-green hunter layers, bone charms, fang pouch and two unequal curved daggers |
| Zelevan | Tallest and thinnest; long vertical coat and floating shoulder elements | Pale blue-white tied-back long hair, long fringe over one side | Deep-purple astral coat with star-map embroidery, ringed time staff and three floating crystal shards |

## Reference image requirements

For each character, create a consistent reference set:
1. Full-body front, three-quarter and back views on a neutral studio background.
2. A close-up sheet for face, hair, materials, insignia and signature equipment.
3. A neutral A-pose or relaxed T-pose with hands and feet unobstructed for 3D reconstruction.
4. A palette/material swatch. Do not bake labels or typography into generated reference images.

The seven-character lineup image is for proportion and style comparison only. It is not a substitute for individual turnaround sheets. Review each character individually for anatomy, accessory placement and back-view consistency.

## Free-first 3D workflow

1. Use generated reference images as visual guides; never assume an image-to-3D service is free until its current quota and export limits are confirmed.
2. Build or refine the meshes in Blender. Use procedural primitives or manual modeling where image-to-3D is unavailable without payment.
3. Keep separate, named mesh groups for body, hair, costume, weapons, accessories and emissive effects.
4. Use a consistent game-ready scale and origin. Apply transforms and keep the character facing +Z.
5. Create a humanoid armature for Leon, Seria, Rize, Gran, Asha and Zelevan. Gear gets a purpose-built mechanical rig with separate pivots for the clamp, sensor and legs.
6. Export GLB/glTF for Three.js. Keep materials PBR-compatible and use a modest texture budget.
7. Validate silhouette, weapon readability, deformation, foot contact and animation clipping in the actual game camera.

## Review checklist

- [ ] Recognizable in a solid-black silhouette test.
- [ ] Distinct height and body width relative to the other six.
- [ ] Face and hair read clearly at normal gameplay camera distance.
- [ ] Costume construction is not a recolour of another character.
- [ ] Signature equipment is visible without hiding the body silhouette.
- [ ] Front, side and back views agree.
- [ ] No accidental royal symbols on Seria.
- [ ] GLB imports into Three.js with correct scale, orientation and materials.
- [ ] Idle, walk, attack, hit and victory poses do not merge accessories or weapons into the body.

## Priority order

1. Lock all seven concept silhouettes and individual turnarounds.
2. Replace placeholder geometry with distinctive character meshes.
3. Rig and validate each character in-game.
4. Only then resume lower-priority gameplay expansion.
