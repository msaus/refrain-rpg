# Meshy asset import through Remote MCP

This repository imports **already-completed** Meshy tasks. It does not call any generation, rigging, animation, retexture, or remesh creation tool. It uses the official Meshy Remote MCP server with the repository's existing `meshy` GitHub Environment secret `MESHY_API_KEY`.

## Official integration path

Meshy's Remote MCP endpoint is `https://mcp.meshy.ai/mcp`. It uses MCP Streamable HTTP and accepts an API key in the `Authorization: Bearer ...` header. The importer uses these read/download tools only:

1. `get_task` — confirm that the existing task has `status: SUCCEEDED`.
2. `download_model` — request a time-limited GLB download URL.
3. Download the file immediately, then validate the GLB 2.0 header, JSON chunk and binary chunk.

The API key needs `task:task:read` and `asset:file:download`; a full-access key includes these permissions. The workflow reads the key only from the GitHub Environment secret. It never prints or commits the API key or the signed download URL.

Official references:
- Remote MCP server, API-key authentication, permissions and tool list: https://docs.meshy.ai/en/api/remote-mcp
- Meshy CLI and CI guidance: https://docs.meshy.ai/en/api/cli

## Batch import

1. Add a completed Meshy task to `config/meshy-assets.json` with its exact task ID, task type and destination path.
2. Open **Actions → Import Meshy assets (Remote MCP) → Run workflow**.
3. Keep `manifest_path` at `config/meshy-assets.json` for environment resources, or choose another curated manifest under `config/`.
4. The workflow validates the GLB files, creates an asset-only branch and opens a PR against the selected base branch.
5. Review the PR and wait for CI before merging. The workflow does not merge automatically.

The manifest intentionally controls which completed tasks map to which game asset paths. It does not blindly import every task in the Meshy account: previews, experiments and unrelated models may be present in the account, and a task ID alone does not determine the correct game destination.

## Single-asset import

Use **Actions → Import one Meshy asset (Remote MCP)**. Supply an existing task ID, its task type if known, and a destination under `public/assets/`. For a rigging task's built-in clip, select `running` or `walking`; otherwise leave the animation option at `none`.

## Idempotence and safety

- A missing asset is downloaded only after `get_task` confirms `SUCCEEDED`.
- A non-empty existing GLB is validated and reused without calling `download_model`, avoiding repeat downloads.
- An existing empty or invalid GLB is an error; it is not silently accepted.
- Output paths must be relative `.glb` paths under `public/assets/`.
- Download URLs must use HTTPS and an approved Meshy/CDN host. Redirects are validated too.
- GLB downloads are capped at 256 MiB by default.
- A download is written to a temporary file and moved into place only after validation.
- The workflow opens a PR; it does not commit directly to `main` or automatically merge.

## Current curated environment tasks

`config/meshy-assets.json` contains the completed broadleaf-tree and foliage-cluster tasks created on December 26, 2026. They are separate reusable resources and have separate output paths under `public/assets/environment/trees/`.

## Party character assets

`config/meshy-party-assets.json` maps the six party members' existing rig and animation tasks plus Gear. The dedicated **Import party character assets from Meshy (Remote MCP)** workflow imports only missing source files, then combines and compresses the character assets, generates the manifest, runs strict asset validation, typechecking, unit tests and the production build. The character source files already present in the repository are validated and reused without another Meshy download.
