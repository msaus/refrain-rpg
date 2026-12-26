# Meshy imports in GitHub Actions

The party-character and environment import workflows use Meshy's official Remote MCP endpoint (`https://mcp.meshy.ai/mcp`) with the existing `MESHY_API_KEY` GitHub Environment secret.

The importer uses only the Remote MCP `get_task` and `download_model` tools. It confirms a task succeeded, requests a GLB download link, downloads and validates the file, then stages it under `public/assets/`. It never calls a task-creation endpoint. API key authentication and the required `task:task:read` plus `asset:file:download` permissions are documented by Meshy. The full-access API key already configured for this repository has the required permission set.

For a new environment model, add a mapping to `config/meshy-assets.json` and run **Actions → Import Meshy assets (Remote MCP)**. For a party character source or animation task, add the mapping to `config/meshy-party-assets.json` and run **Actions → Import party character assets from Meshy (Remote MCP)**.

A mapping includes the exact task ID, Meshy task type, and repository destination. A rigging task can provide the rigged character GLB and its built-in `running` or `walking` animation using the `animation` selector. Separately-created clips use their own animation task IDs.

Existing non-empty GLBs are validated and reused without requesting another download URL. Only missing files are downloaded. After the asset changes, the workflow creates a feature branch and opens a PR; it does not merge the PR.

Never place the API key, OAuth token or signed download URL into workflow inputs, source files, logs, PRs or chat.

Official documentation:
- https://docs.meshy.ai/en/api/remote-mcp
- https://docs.meshy.ai/en/api/cli
