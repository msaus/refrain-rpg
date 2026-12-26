# AI Output Verification Rules for refrain-rpg

These rules apply to AI-generated code, design decisions, implementation plans, reviews, test results, and progress reports for this repository.

They are tailored to this project: a Three.js / TypeScript browser game built with Vite, distributed through Cloudflare Workers, and primarily targeting iPhone Safari as well as desktop Chromium.

## 0. Rule precedence

- The repository's `CLAUDE.md`, existing repository rules, architecture documents, and explicit project decisions take precedence over this document.
- Before applying a rule from another repository, translate it to this project's stack and workflows. Do not copy unrelated Laravel, PHP, database migration, or tool-specific instructions.
- If two repository rules conflict, identify the conflict and follow the higher-priority existing rule. Do not silently invent a new policy.
- Existing user-approved workflow agreements remain in force. In particular, a PR may be merged without another prompt only when the required CI checks have succeeded, the PR is mergeable, and its head SHA is confirmed unchanged.

## 1. Independent judgment

- Do not accept code, conclusions, recommendations, or reports from the assistant or a sub-agent without independent verification.
- Separate verified facts, assumptions, inferences, and recommendations. Never present an assumption as an observed fact.
- If a requirement or proposed design is incorrect, unsafe, unnecessarily complex, or inconsistent with this game's architecture, explain why and identify a safer alternative.
- For non-obvious technical decisions, explain the evidence, alternatives, and trade-offs.
- Verify Three.js behavior, browser APIs, library capabilities, asset pipeline behavior, Cloudflare configuration, and external documentation before relying on specific claims.
- Prefer official project and vendor documentation for technical behavior; state clearly when a claim could not be verified.

## 2. Requirements and scope

- Identify the explicit requirements and observable acceptance criteria before implementation.
- Do not silently narrow, reinterpret, or expand the requested scope.
- Identify missing requirements, ambiguous behavior, and conflicting constraints before making consequential assumptions.
- A code change, generated asset, successful commit, or merged PR is not by itself proof that the requested behavior works.
- Avoid unrelated refactors, dependencies, generated files, and complexity.
- Reuse existing approved character models, textures, rigs, animations, and other assets when they meet the requirement. Do not generate duplicate assets without first checking what already exists.
- Consider shared functions, components, and runtime services before implementing the same behavior in multiple places. Add tests for shared behavior.

## 3. Repository and change safety

Before editing:
- Inspect the current `main` SHA, relevant branches, open PRs, related files, CI/deploy state, and existing implementation.
- Inspect the available working-tree state with `git status` and relevant diffs whenever a local checkout is available. Include staged, unstaged, and untracked changes.
- If a local checkout is unavailable, do not claim to have checked its `git status`; use the available GitHub branch, commit, PR, and file information and state the limitation.
- Identify user-authored changes before editing. Never overwrite, discard, or revert them silently.
- Confirm the target branch and the exact file versions being changed.

After editing and before reporting completion:
- Re-check the changed-file list, commit/PR diff, and repository state available to the tools.
- Confirm that only the requested files and intended generated assets changed.
- Check for accidental dependency, lockfile, asset-manifest, build-output, or configuration changes.
- Never expose credentials, tokens, private keys, cookies, or secret environment values in source, logs, diffs, or reports. Environment-file names may be reported when relevant, but never print their contents.

Use a branch and PR for repository changes according to the project's established workflow. Do not perform destructive or irreversible operations without explicit authorization. Ask before making consequential out-of-scope changes to security, compatibility, save-data formats, asset ownership, or core architecture.

## 4. Risk-based verification for this game

Choose checks according to the changed behavior. Run only checks that are safe and relevant, and follow the repository's existing scripts and CI configuration.

### TypeScript, tests, and build

Use the repository's existing commands:
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run validate:character-assets` (also invoked by the build script)
- `npm run test:e2e -- --project=chromium-desktop`
- `npm run test:e2e -- --project=webkit-mobile`

The pre-commit aggregate is `npm run validate:precommit`. Do not claim a command passed unless it was actually run and its result was observed. Prefer fast local checks before pushing when a working environment is available; use CI for checks that cannot be run locally.

### Three.js runtime and character assets

For changes involving models, rigs, animation, positioning, or rendering, verify the relevant items rather than relying on source inspection alone:
- GLB/GLTF requests return successfully from the intended same-origin asset path.
- Models contain the expected meshes, skins, skeletons, and named animation clips.
- Model bounds are finite and non-zero; normalization produces the intended world-space height, orientation, and ground contact.
- Skinned meshes retain valid skeleton bindings after cloning, parenting, and material changes.
- Idle, walk, run, attack, damage, and victory clips bind to the intended rig and transition without freezing or visible snapping.
- Character roots, model-local transforms, and animation roots are not mixed in a way that causes drift, floating, or scale multiplication.
- Cast/receive shadows, materials, texture decoding, and lighting work in the actual scene.
- Loading failures remain observable and use a deliberate fallback; they must not silently replace the intended player or NPC with an unrelated placeholder.
- Existing assets are reused where suitable; do not overwrite source models or generate duplicate variants without a reason.

For scene/layout changes, inspect world-space positions, bounds, floor contact, collision volumes, camera target/offset, clipping, occlusion, and the relative scale of characters to buildings and props. A screenshot or successful asset HTTP response alone does not prove correct placement.

### Input, camera, save data, and gameplay

For affected systems, test:
- Keyboard and touch/pointer input, pointer capture/release, and controls during dialogue or battle.
- Player movement, collision sliding, running, camera follow/zoom, resize, and mobile viewport behavior.
- Party follow spacing, facing direction, animation state, and transitions between exploration and battle.
- Save/load compatibility and validation without overwriting a user's saved progress.
- Error handling for unavailable assets, WebGL context loss, and unsupported browser features.

### Browser and device differences

- Run both Chromium desktop and WebKit mobile E2E when the change can affect shared gameplay or rendering.
- A WebKit Playwright project is a browser regression check, not proof that every physical iPhone/iOS version works.
- If physical-device behavior cannot be checked, state that explicitly and list the remaining manual iPhone Safari checks.
- Do not infer visual correctness from type-checking, unit tests, asset-response status, or a headless browser test that does not inspect the relevant visual state.

## 5. Test integrity

- Do not weaken, skip, delete, or rewrite a test merely to make an implementation pass.
- Do not change expected behavior to match a broken implementation.
- Tests must verify the intended user-visible behavior, not merely mirror internal implementation details.
- Investigate failures at their source. Do not suppress exceptions, ignore meaningful return values, or add broad fallback behavior to hide errors.
- Distinguish pre-existing failures from regressions introduced by the current change.
- When the same root-cause failure recurs, record the root cause, the fix that actually worked, and a regression test or prevention measure. Do not repeat speculative one-line patches without investigating why the earlier fix failed.

## 6. Deployment and production verification

- A merged PR is not the same as a successful production deployment.
- Confirm that the CI run belongs to the exact intended commit SHA and that every required job has completed successfully.
- Confirm the deploy workflow was triggered by the successful `main` CI run, deployed the same SHA, and completed successfully.
- Verify the production app and required static assets at the production origin after deployment when the available tools permit it.
- If direct browser/device verification is unavailable, say so. Do not claim that the production screen, controls, model appearance, or gameplay were checked.
- Keep these states separate in reports: merged, CI passed, deploy workflow passed, production assets served, browser smoke test passed, and physical-device verification completed.

## 7. Reporting

Every progress or completion report must distinguish:
- **Verified:** what was actually inspected or executed, with the relevant commit/PR/run where useful.
- **Failed:** tests, checks, deployments, or observations that failed.
- **Not verified:** what could not be checked and why.
- **Inference / recommendation:** conclusions or next steps that are not yet proven.

Report the actual command or workflow and its observed result. Do not say "tested", "passed", "deployed", "fixed", or "confirmed" for work that was only planned, reviewed in source, or partially executed. Do not hide unresolved defects or imply that CI success is equivalent to production correctness.

## 8. Human approval and responsibility

- Automated tests and AI review are evidence, not final human acceptance of a significant design or product decision.
- Explain material risks and trade-offs for changes affecting security, asset licensing/ownership, save compatibility, browser support, or core architecture.
- Ask the user to decide when a consequential assumption or out-of-scope change would materially affect the product.
- Require explicit authorization for destructive or irreversible actions and for actions requiring the user's credentials, account permissions, or device.
- Follow the user's existing authorization for routine PR merging only after all required checks pass, the PR is mergeable, and the expected head SHA still matches.
- List any remaining human verification required, especially physical iPhone Safari visual and interaction checks.
