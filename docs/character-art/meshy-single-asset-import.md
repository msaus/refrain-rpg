# Importing one existing Meshy asset

Use **Actions → Import one Meshy asset (Remote MCP)**. Enter the completed task ID, the task type where known, and a destination such as `public/assets/environment/props/market-cart.glb`.

The workflow uses the official Meshy Remote MCP server with the `MESHY_API_KEY` secret from GitHub Environment `meshy`:

1. Call `get_task` and require `status: SUCCEEDED`.
2. Call `download_model` for `format: glb` (or choose `running`/`walking` for a rigging task's built-in animation).
3. Download the temporary signed URL immediately.
4. Validate the GLB 2.0 container and write the file into `public/assets/`.
5. Push an asset-only branch and open a PR against the selected base branch.

No generation endpoint is called. Existing non-empty GLBs are validated and reused without a second download. The workflow does not merge the PR.

For repeatable batches, update a JSON manifest under `config/` and use **Actions → Import Meshy assets (Remote MCP)** instead. The mapping from a Meshy task ID to a game path is explicit; the workflow does not guess a destination from the prompt.

Never put API keys, OAuth tokens or signed URLs into workflow inputs, source files, logs or PR comments.
