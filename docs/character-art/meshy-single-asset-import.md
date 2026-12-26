# Importing individual Meshy GLB assets

Use the GitHub Actions workflow **Import a Meshy GLB asset** for completed Meshy tasks. It reuses the official Meshy CLI device-code OAuth flow introduced for the Leon import in PR #27; it does not regenerate a model and does not require copying signed download URLs into the repository.

## Steps

1. Open **Actions → Import a Meshy GLB asset → Run workflow** on the default branch.
2. Enter the existing completed Meshy task ID.
3. Set the destination under `public/assets/`, ending in `.glb` (for example, `public/assets/environment/trees/broadleaf.glb`).
4. Select the feature branch to receive the asset (default: `feat/modular-world-assets`).
5. Start the workflow. In the **Authenticate Meshy account** log, open the one-time verification URL and approve the device code using the Meshy account that owns the task.
6. The workflow downloads the existing GLB, checks the GLB magic header and non-empty file, then commits and pushes it to the selected branch.

The workflow rejects paths outside `public/assets/`, path traversal, invalid task IDs, and destinations that already exist. It only downloads; no generation endpoint is called. Never put API keys, OAuth tokens, or device codes in workflow inputs, repository files, or PR comments.

The existing **Import Leon assets from Meshy** workflow remains unchanged and continues to handle the six-part Leon rig/animation import.
