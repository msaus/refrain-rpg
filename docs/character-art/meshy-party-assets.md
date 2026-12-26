# Party character assets from Meshy

The party character source assets are mapped in `config/meshy-party-assets.json`. The manifest includes the six humanoid characters' rig, running clip, idle, walk, attack, damage and victory clips, plus Gear's static GLB.

Run **Actions → Import party character assets from Meshy (Remote MCP)** and explicitly confirm the import. The job:

1. Validates existing files and skips them without another Meshy download call.
2. Uses Meshy's official Remote MCP `get_task` and `download_model` tools for missing files only.
3. Validates each downloaded GLB before writing it to `public/assets/characters/source/`.
4. Combines each humanoid rig with its clips, compresses the output, generates the character manifest, and runs strict asset validation, typechecking, unit tests and a production build.
5. Pushes the result to an asset-only branch and opens a PR.

No model or animation generation task is started, and no API key or signed URL is written to the repository or logs. Missing-file downloads may count toward the Meshy plan's download allowance; already-present files are not downloaded again.


The protagonist Leon now uses the already-completed rigging task `01a2b2e1-1cbd-7662-8ebd-f145d9814da8`, imported as `source/leon/protagonist-rig.glb`. The previous optimized protagonist model is preserved as `leon-villager.glb` and is reused by the first village resident. No new model generation is part of this swap.
