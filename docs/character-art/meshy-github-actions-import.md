# Meshy asset import workflow

The generated Leon rig and animation clips are imported from Meshy's API by a manually dispatched GitHub Actions workflow. This keeps signed download URLs out of workflow inputs and logs.

## One-time setup

1. In Meshy, create an API key with permission to read your generated tasks.
2. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Create a secret named `MESHY_API_KEY` and paste the API key. Never put the key in source code, workflow inputs, or issue/PR comments.

The workflow uses the official Meshy API v2 task endpoint and downloads only HTTPS files from `assets.meshy.ai`. It never prints signed URLs or the API key. It validates the GLB magic header and rejects individual files larger than 90 MiB.

## Import the existing Leon generation

Run **Actions → Import Leon assets from Meshy → Run workflow** on branch `feat/external-glb-mobile-runtime`. Enter the six existing task IDs:

| Input | Task ID |
|---|---|
| Rig | `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` |
| Idle | `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` |
| Walk | `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` |
| Attack | `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` |
| Damage | `01a2ad39-a47f-73dc-a9de-5412877bf706` |
| Victory | `01a2ad39-a9bf-71c4-91e4-1d1280da9050` |

The workflow downloads the six source GLBs into `public/assets/characters/source/leon/` and commits them to the feature branch. It does not regenerate models or spend Meshy generation credits.

## Important compatibility note

Meshy task IDs created through the connected Meshy app may not be addressable by the public API v2, depending on how the app created the tasks and the API account's access. If the workflow reports HTTP 404 or an API authorization error, do not regenerate the assets. Use Meshy's own web-app download or export flow for those task IDs, then use the repository's existing compression/validation pipeline.

Importing source files is not approval to enable the runtime or merge. The rig and five clips still need visual inspection, skeleton/clip compatibility checks, animation integration, compression, and browser testing.
