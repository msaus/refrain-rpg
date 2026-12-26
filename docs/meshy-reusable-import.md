# Reusable Meshy GLB import

This workflow imports an **already-generated** Meshy task. It does not call any generation endpoint and does not spend model-generation credits.

## Automatic checks

Every pull request that changes the importer, its tests, or this workflow runs:

- Python syntax compilation.
- Offline unit tests for GLB 2.0 structure, JSON/BIN chunk consistency, URL allowlisting, and safe output paths.

These checks do not require Meshy credentials or consume Meshy downloads.

## Import an existing task

1. Open **Actions → Reusable Meshy GLB import → Run workflow**.
2. Enter the succeeded Meshy task ID.
3. Set a destination such as `public/assets/environment/trees/broadleaf.glb` or `public/assets/characters/source/leon/rig.glb`.
4. Select an existing feature branch. Avoid importing directly into `main`; use a feature branch and review its PR.
5. Run the workflow.

The repository's GitHub Actions environment named `meshy` must contain `MESHY_API_KEY`. The importer requests the task's GLB URL from the Meshy v2 task API, accepts only HTTPS URLs on approved Meshy/CDN hosts, follows only similarly allowlisted redirects, limits the download size, and validates the GLB 2.0 header and chunks.

If the destination already exists, the workflow downloads and validates the new file, then compares SHA-256 hashes. An identical file is treated as success without a redundant commit. A different existing file is preserved and the run fails rather than overwriting it.

## Character animation pipeline

This workflow imports individual source GLBs. Combining rig and animation clips, KTX2/Basis and Meshopt compression, manifest generation, and strict party-character validation remain separate steps in `import-party-character-assets.yml`. That workflow currently uses Meshy's interactive device-code authentication; it is intentionally not run automatically because it requires a person to approve account access.

## Security and limits

- Never put API keys or signed download URLs in workflow inputs, logs, commits, or documentation.
- Output files must be relative `.glb` paths under `public/assets/`.
- Maximum download size defaults to 256 MiB; set `MAX_GLB_BYTES` only in a controlled workflow environment if a known asset needs a different limit.
- The importer refuses to overwrite different existing content.
