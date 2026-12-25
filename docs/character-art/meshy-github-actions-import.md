# Meshy asset import workflow

The six existing Leon files are downloaded with the official Meshy CLI. This is important because tasks created through a Meshy connector may not contain reusable download URLs in their task response. The official CLI can request each file's download link through an authenticated Meshy account session.

Official references:
- Meshy CLI usage and download behavior: https://github.com/meshy-dev/meshy-cli/blob/main/docs/usage.md
- Meshy CLI source: https://github.com/meshy-dev/meshy-cli
- Meshy Remote MCP download behavior: https://docs.meshy.ai/en/api/remote-mcp

## Import the existing Leon generation

1. Open **Actions → Import Leon assets from Meshy → Run workflow** on branch `feat/external-glb-mobile-runtime`.
2. Enter the six existing task IDs below.
3. Start the workflow.
4. Open the workflow log at **Authenticate Meshy account**. It prints a one-time device verification URL and code.
5. Open that URL, sign in to the Meshy account that owns these tasks, and approve the CLI access. The workflow waits for this approval.
6. After authentication, the workflow downloads the six GLBs, checks that each file is non-empty and has the GLB magic header, and commits them to the feature branch.

| Input | Task ID |
|---|---|
| Rig | `01a2ad38-621b-7798-a1c8-5b00a8bb4aa4` |
| Idle | `01a2ad39-9339-7455-b61c-9ed6dacf1dbe` |
| Walk | `01a2ad39-9957-72d7-bc0c-a91f4a02bb8e` |
| Attack | `01a2ad39-9f07-727b-96d4-249eaf6d2c0f` |
| Damage | `01a2ad39-a47f-73dc-a9de-5412877bf706` |
| Victory | `01a2ad39-a9bf-71c4-91e4-1d1280da9050` |

The workflow uses Meshy's device-code OAuth login rather than the API key secret. The official CLI documentation states that the device-code login works in CI and that tasks created through a Meshy connector can require the authenticated account to request download links. An API key alone cannot request those connector-task links. No generation endpoint is called; downloading does not regenerate the models.

## Output

The six source GLBs are committed to `public/assets/characters/source/leon/`. They are not automatically combined or approved for runtime. The rig and clips still need visual inspection, skeleton/clip compatibility checks, animation integration, compression, and browser testing.

If device-code approval is not completed before the workflow timeout, rerun the workflow and approve the new code. Never paste API keys, OAuth tokens, or device codes into repository files, workflow inputs, PR comments, or chat.
