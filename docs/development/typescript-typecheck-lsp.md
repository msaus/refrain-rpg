# TypeScript type checking and LSP

## Type-checking contract

Run:

```bash
npm run typecheck
```

This executes TypeScript project-reference checking for both the application and Node-side configuration projects. The `--force` flag makes the check independent of stale incremental build metadata. CI runs this as a dedicated step before tests and bundling, so type errors are reported directly rather than being hidden among later build output.

The existing compiler settings already enable `strict`, `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch`. Keep these checks enabled. Add stronger flags such as `noUncheckedIndexedAccess` only after fixing and reviewing the resulting call sites in a separate change; enabling it without a repository-wide audit can create a large unrelated migration.

## TypeScript language server (LSP)

The TypeScript language service is editor-side, not a production dependency and not a GitHub Actions service. It should use the workspace's pinned TypeScript version from `node_modules/typescript` so editor diagnostics match CI.

- VS Code: the built-in TypeScript/JavaScript language service provides TypeScript LSP features. Open this repository as the workspace and select the workspace TypeScript version from the TypeScript status-bar item or `TypeScript: Select TypeScript Version` → `Use Workspace Version`.
- Claude Code: LSP integration is provided by a Claude Code LSP plugin, not by adding an LSP executable to the game's runtime dependencies. Install and enable the TypeScript LSP plugin in the Claude Code environment with `/plugin`; then restart the session so the server can attach to this workspace. Keep that machine/user-level plugin configuration out of the game repository.

## CI gate

The `verify` job runs `npm run typecheck` before unit tests and the production build. The PR-head Cloudflare parity job also runs the same command before building. A type error therefore blocks both normal PR verification and the Cloudflare-equivalent build check.
