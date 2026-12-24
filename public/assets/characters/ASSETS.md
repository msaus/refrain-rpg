# Character assets

The humanoid models in this directory are derived from Quaternius's **Universal Base Characters** and **Modular Character Outfits - Fantasy** packs.

- Author: Quaternius
- Source: https://quaternius.com/packs/universalbasecharacters.html
- Outfit source: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html
- License: CC0 1.0 Universal (public-domain dedication)
- License text: https://creativecommons.org/publicdomain/zero/1.0/

The two GLB files were copied from the public asset manifest in https://github.com/marginsystems/the-lost-storm:
- `villager-male.glb` — male Ranger-style humanoid
- `villager-female.glb` — female Ranger-style humanoid

The source project documents both base-character and fantasy-outfit assets as CC0. The original creator's license applies to the included character geometry and materials. This project's source code remains under its own repository license.

The models are loaded locally by Three.js GLTFLoader. The app retains its procedural character fallback if either model fails to load.

- `animation-source.glb` — Quaternius Universal Animation Library 2 (Standard), used as the source of compatible humanoid idle and walk clips.
- Animation library source: https://quaternius.com/packs/universalanimationlibrary2.html
- Animation library license: CC0 1.0 Universal.
