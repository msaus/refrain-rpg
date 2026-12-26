# Meshy GLB import (Python)

The importer uses the Meshy API to retrieve a succeeded task's short-lived GLB URL, downloads it, validates the GLB 2.0 container and JSON metadata, then commits and pushes the asset to the selected feature branch. The signed URL is never entered manually or written to logs or repository files.

## One-time setup

In GitHub, open **Settings → Environments → meshy → Environment secrets** and add:

- Name: `MESHY_API_KEY`
- Value: your Meshy API key

Do not paste the key into the repository, workflow inputs, or chat. The previous `MESHY_SIGNED_DOWNLOAD_URL` secret is no longer used by this workflow and can be removed after the new workflow is verified.

## Run

Open **Actions → Import Meshy GLB asset (Python) → Run workflow** and provide:

- `task_id`: the completed Meshy task ID
- `target_branch`: defaults to `fix/meshy-api-glb-download`
- `output_path`: defaults to `public/assets/environment/trees/broadleaf.glb`

The script calls `GET https://api.meshy.ai/openapi/v2/tasks/{task_id}`, reads `output.model_urls.glb`, downloads it, validates the GLB, and commits it. Meshy signed URLs are fetched at run time, so they do not need to be refreshed manually.

## Local use

Set `MESHY_API_KEY` and `MESHY_TASK_ID` in the environment, then run:

```bash
TARGET_BRANCH='fix/meshy-api-glb-download' python scripts/import_meshy_glb.py
```

The script requires Python 3.10+ and Git. It refuses to overwrite an existing asset, enforces a 256 MiB default size limit, and only accepts HTTPS URLs from Meshy/CDN hostnames.
