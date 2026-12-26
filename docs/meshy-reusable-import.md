# Meshy resource import automation

This workflow imports **existing completed** Meshy tasks. It does not generate, rig, animate, remesh or retexture models.

## Authentication and API

The workflow uses the official Meshy Remote MCP endpoint, `https://mcp.meshy.ai/mcp`, with the repository's GitHub Environment secret `meshy / MESHY_API_KEY`. The API key must allow task reading and file downloads. It is never written to the repository or printed in logs.

The importer calls only:
1. `get_task` and requires `status: SUCCEEDED`.
2. `download_model` with `format: glb` (and an optional rigging animation selector).
3. It immediately downloads the signed URL and validates the GLB 2.0 container.

Official documentation:
- https://docs.meshy.ai/en/api/remote-mcp
- https://docs.meshy.ai/en/api/cli

## Batch import

Edit `config/meshy-assets.json` and add a completed task ID, its exact task type and a destination under `public/assets/`. Then run **Actions → Import Meshy assets (Remote MCP)** and select the manifest and base branch.

The workflow validates files, skips valid files already in the repository, downloads only missing assets, creates an asset-only branch and opens a PR. It does not merge automatically.

## Character assets

`config/meshy-party-assets.json` maps the six party characters' rig and animation tasks plus Gear. The dedicated party workflow uses the same importer, then combines and compresses the character assets and runs strict asset validation, typechecking, tests and a production build.

## Safety and repeatability

- Existing non-empty GLBs are validated and reused without calling Meshy.
- Empty or malformed existing files fail rather than being silently accepted.
- Output paths are restricted to relative `.glb` paths under `public/assets/`.
- Download URLs and redirects must use HTTPS and an approved Meshy/CDN host.
- Downloads are capped at 256 MiB and written to a temporary file before being moved into place.
- Only curated manifest tasks are imported; the account's entire task history is never imported.
- The workflow opens a PR and never pushes assets directly to `main` or merges automatically.
