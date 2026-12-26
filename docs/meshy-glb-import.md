# Meshy GLB import (Python)

The importer downloads a Meshy signed GLB URL, validates the GLB 2.0 container and JSON metadata, then commits and pushes the asset to the selected feature branch.

## GitHub Actions

The workflow `.github/workflows/import-meshy-glb-python.yml` reads the URL from the `meshy` GitHub Environment secret named `MESHY_SIGNED_DOWNLOAD_URL`. The URL is never written to logs or repository files.

1. In Meshy, obtain a fresh GLB URL with the connected Meshy `download_model` action.
2. Update the `MESHY_SIGNED_DOWNLOAD_URL` secret in the GitHub `meshy` environment.
3. Run **Actions → Import Meshy GLB asset (Python)**.

Meshy signed URLs expire (typically within two days), so this secret must be refreshed for each new model. Do not put signed URLs in workflow inputs, commits, issues, or logs: this repository is public.

## Local use

Run from a clean repository checkout with the same environment variable set:

```bash
MESHY_SIGNED_DOWNLOAD_URL='https://assets.meshy.ai/…' \
TARGET_BRANCH='feat/import-tree-glb-assets' \
python scripts/import_meshy_glb.py
```

The script requires Python 3.10+ and Git. It refuses to overwrite an existing asset and only accepts HTTPS URLs from Meshy/CDN hostnames.
