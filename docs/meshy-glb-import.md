# Meshy GLB import (Python)

The importer first uses the Meshy API v2 task response. If a task created through Meshy's connected app/agent path omits `output.model_urls.glb`, it falls back to the existing `MESHY_SIGNED_DOWNLOAD_URL` Environment secret. It downloads the GLB, validates the GLB 2.0 container and JSON metadata, then commits and pushes the asset to the selected feature branch. The signed URL is never written to logs or repository files.

## One-time setup

In GitHub, open **Settings → Environments → meshy → Environment secrets** and add:

- `MESHY_API_KEY`: Meshy API key with full access.
- `MESHY_SIGNED_DOWNLOAD_URL`: short-lived GLB download URL returned by Meshy's connected app. Used only when the REST task response omits the model URL.

Keep the signed URL secret current because Meshy download links expire. Do not paste either secret into the repository, workflow inputs, or chat.

## Run

Open **Actions → Import Meshy GLB asset (Python) → Run workflow** and provide:

- `task_id`: the completed Meshy task ID
- `target_branch`: defaults to `fix/meshy-api-glb-download`
- `output_path`: defaults to `public/assets/environment/trees/broadleaf.glb`

The script calls `GET https://api.meshy.ai/openapi/v2/tasks/{task_id}` first. If `output.model_urls.glb` is absent, it uses `MESHY_SIGNED_DOWNLOAD_URL`, then validates and commits the GLB. The workflow also runs for updates to this PR.

## Local use

Set `MESHY_API_KEY` and `MESHY_TASK_ID` in the environment, then run:

```bash
TARGET_BRANCH='fix/meshy-api-glb-download' python scripts/import_meshy_glb.py
```

The script requires Python 3.10+ and Git. It refuses to overwrite an existing asset, enforces a 256 MiB default size limit, and only accepts HTTPS URLs from Meshy/CDN hostnames.
