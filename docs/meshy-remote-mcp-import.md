# Meshy asset import through Remote MCP

This repository imports **already-completed** Meshy tasks. It does not call any generation, rigging, animation, remesh, or retexture creation tool. It uses the official Meshy Remote MCP endpoint `https://mcp.meshy.ai/mcp` and the existing GitHub Environment secret `meshy / MESHY_API_KEY`.

## Authentication and permissions

Meshy's Remote MCP accepts an API key in the `Authorization: Bearer msy_...` header. The key needs `task:task:read` for `get_task` and `asset:file:download` in addition for `download_model`. A full-access API key includes these scopes.

**Important:** Meshy Remote MCP does not accept API keys with an IP allowlist. The official docs specify that such keys return `403 ip_not_authorized`. Since GitHub-hosted runner IP addresses are not fixed, the key stored in the `meshy` Environment must not have an IP allowlist.

The key is read only from the GitHub Environment secret. It is never printed or committed. The importer also avoids printing Meshy's short-lived signed download URLs.

Official references:
- Remote MCP authentication, endpoint, permissions and tools: https://docs.meshy.ai/en/api/remote-mcp
- MCP 2026-07-28 Streamable HTTP: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
- MCP 2026-07-28 versioning: https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning

## API call sequence

For each missing resource, the importer calls only:
1. `get_task` and requires `status: SUCCEEDED`.
2. `download_model` with `format: glb` (optionally `animation: running|walking` for a rigging task).
3. It immediately downloads the returned signed URL, then validates the GLB 2.0 header, JSON chunk, asset version and optional binary chunk.

It uses MCP Streamable HTTP with the current stateless protocol version, request metadata and required method/name headers. No task-creation API is called.

## Workflows

- **Import Meshy assets (Remote MCP)** uses `config/meshy-assets.json` for environment resources such as trees and foliage.
- **Import one Meshy asset (Remote MCP)** imports one existing task to a specified path.
- **Import party character assets from Meshy (Remote MCP)** uses `config/meshy-party-assets.json` for the six party members and Gear.

The manifests intentionally control the mapping from each exact Meshy task ID to its repository destination. The workflow does not guess file paths from model prompts or import every task in the Meshy account.

When imported files are new, the workflow creates an asset-only branch. It opens a PR automatically if the repository allows GitHub Actions to create pull requests. If that setting is disabled, it preserves the branch and publishes a compare link in the Actions summary. It never merges an asset PR automatically.

For automatic PR creation, enable **Settings → Actions → General → Workflow permissions → Allow GitHub Actions to create and approve pull requests**.

## Idempotence and safety

- A non-empty existing GLB is validated and reused without a Meshy download request.
- Missing files are downloaded only after `get_task` confirms the task is `SUCCEEDED`.
- An existing empty or invalid file fails clearly; the importer does not silently accept or overwrite it.
- Output paths must be relative `.glb` paths under `public/assets/`.
- Download URLs and redirects must use HTTPS and an approved Meshy/CDN host.
- Downloads are capped at 256 MiB by default and are written to temporary files before validation.
- The workflow opens a PR; it does not commit directly to `main` or automatically merge.

## Current manifests

`config/meshy-assets.json` contains the two completed environment tasks: the broadleaf tree and a reusable foliage cluster generated on December 26, 2026.

`config/meshy-party-assets.json` contains 43 output mappings for 37 unique completed task IDs: the six party characters' rig/run/idle/walk/attack/damage/victory assets and Gear. The 43 source GLBs already exist on `main`; the party workflow validates and reuses them without redownloading.
