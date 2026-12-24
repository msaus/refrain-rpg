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
