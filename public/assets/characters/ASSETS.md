# Character assets

All humanoid geometry and outfit parts in this directory are from Quaternius packs and are documented as CC0 1.0 Universal.

- Creator: Quaternius
- Universal Base Characters: https://quaternius.com/packs/universalbasecharacters
- Modular Character Outfits - Fantasy: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html
- Animation source: https://quaternius.com/packs/universalanimationlibrary.html
- License: CC0 1.0 Universal: https://creativecommons.org/publicdomain/zero/1.0/

Files:
- `villager-male.glb`, `villager-female.glb`: base head, eyes and eyebrows
- `man-ranger.glb`, `woman-ranger.glb`: modular ranger outfit meshes
- `man-peasant.glb`, `woman-peasant.glb`: peasant outfit meshes
- `hair-male.glb`, `hair-female.glb`: rigged hairstyle and facial-hair variants
- `headgear-male.glb`: rigged helmets and circlets
- `animation-source.glb`: humanoid animation clips

The base head and outfit assets share the same 65-bone humanoid rig. At runtime, the app combines the head meshes with the selected outfit skeleton and hides unused outfit variants. Files are loaded locally; no external model hosting or runtime CORS dependency is used.

The source asset bundle and license manifest are documented in https://github.com/marginsystems/the-lost-storm. Original Quaternius licensing applies to the model assets; this project's source code remains under its repository license.


## Original party character models

The game-specific party models are imported from the project's existing Meshy tasks and bundled locally:

- Humanoid rigs: Leon, Seria, Rize, Gran, Asha and Zelevan.
- Each humanoid GLB contains Idle, Walk, Run, Attack, Damage and Victory clips.
- Gear is a distinct non-humanoid crawler. Its static GLB is paired with procedural chassis motion in the runtime.
- Final runtime assets are `leon.glb`, `seria.glb`, `rize.glb`, `gran.glb`, `asha.glb`, `zelevan.glb` and `gear.glb`.
- `leon-villager.glb` preserves the previous protagonist model for village residents and other NPC reuse; the new protagonist rig is imported separately before `leon.glb` is rebuilt.
- Downloaded source rigs and animation clips are retained under `source/{character}/`.
- Task IDs, import steps and character design summaries and task IDs are recorded in `docs/character-art/meshy-party-assets.md`.

All final GLBs are compressed with KTX2/Basis textures and Meshopt geometry/animation data. The runtime loads each asset only when its character becomes visible, keeping initial iPhone downloads and memory use bounded.
