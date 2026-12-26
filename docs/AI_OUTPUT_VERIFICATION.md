# AI Output Verification Rules for refrain-rpg

These rules apply to AI-assisted code, design decisions, implementation plans, reviews, test results, and progress reports for this repository. They are tool-neutral: they do not require Claude, Claude Code, or any specific AI assistant.

Project context: Three.js / TypeScript browser game, Vite build, Cloudflare Workers distribution, with iPhone Safari as the primary target and desktop Chromium as an additional target.

## 1. Rule precedence and technical sources

- Follow explicit user decisions, the current repository architecture, and the relevant project documentation.
- Do not introduce instructions tied to an AI vendor, editor, IDE, or agent unless the project explicitly adopts that tool.
- Translate external examples to this project's actual stack. Do not copy unrelated Laravel, PHP, database migration, or other framework-specific instructions.
- If repository rules conflict, identify the conflict and follow the higher-priority project decision; do not silently invent policy.
- Prefer official Three.js, browser, library, Cloudflare, and asset-format documentation for technical claims. State clearly when a claim could not be verified.
- Separate observed facts, assumptions, inferences, and recommendations.

## 2. Requirements and implementation

- Identify explicit requirements and observable acceptance criteria before implementation.
- Do not silently narrow, reinterpret, or expand requested scope.
- A code change, generated asset, successful commit, or merged PR is not by itself proof that the requested behavior works.
- Avoid unrelated refactors, dependencies, generated files, and complexity.
- Reuse existing approved character models, textures, rigs, animations, and other assets when they meet the requirement. Check existing assets before generating replacements.
- Before duplicating behavior, consider shared functions, components, and runtime services. Prefer a common implementation where appropriate and add tests for shared behavior.
- When the same root-cause defect recurs, investigate why the previous fix failed. Record the root cause, effective fix, and prevention/regression test rather than applying repeated speculative patches.

### Project-specific Three.js and mobile constraints

- Do not build production character bodies by assembling primitive geometries such as boxes, spheres, capsules, or cylinders. Use approved external `.glb` / `.vrm` character assets. Primitive meshes may be used for environment props, hitboxes, debug markers, or clearly identified temporary fallbacks, but must never be presented as a visually approved final character.
- Load `.glb` models with Three.js `GLTFLoader` and animate them with `AnimationMixer`; load `.vrm` models with `@pixiv/three-vrm` and call `vrm.update(delta)`.
- Use `SkeletonUtils.clone` when instantiating skinned character models. Keep model paths/URLs in configuration rather than scattering literals across gameplay code.
- A fallback must be visible and report loading failure, but it is not automatically an approved production character. Do not silently replace the intended model with an unrelated placeholder.
- Use `ACESFilmicToneMapping`, `PCFSoftShadowMap`, and image-based lighting as the baseline. Enable mesh shadow casting/receiving recursively where appropriate; use fog and contrast to establish scene depth.
- Use clamped delta time for movement and animation (for example, `Math.min(delta, 0.05)`). Handle resize and cap renderer pixel ratio at `Math.min(window.devicePixelRatio, 2)`.
- Keep rendering separate from input handling and support both keyboard and touch/virtual joystick controls.

## 3. Repository and change safety

Before editing:
- Inspect the current `main` SHA, relevant branches, open PRs, related files, CI/deploy state, and existing implementation.
- When a local checkout is available, inspect `git status` and relevant diffs, including staged, unstaged, and untracked changes.
- If no local checkout is available, do not claim to have checked its working tree; use available GitHub branch, commit, PR, and file information and state the limitation.
- Identify user-authored changes and never overwrite, discard, or revert them silently.
- Confirm the target branch and exact file versions.

After editing:
- Re-check the changed-file list, commit/PR diff, and repository state available to the tools.
- Confirm only intended files and generated assets changed.
- Check for accidental dependency, lockfile, asset-manifest, build-output, or configuration changes.
- Never expose credentials, tokens, private keys, cookies, or secret environment values.

- Create pull requests as Draft by default. Mark them ready only after the change has been self-reviewed and the relevant verification is complete; retain the user's existing authorization for routine merging only when all required CI checks pass and the PR head SHA is unchanged.

Use a branch and PR according to the repository workflow. Do not perform destructive or irreversible operations without explicit authorization. Ask before consequential out-of-scope changes to security, compatibility, save-data formats, asset ownership, or core architecture.

## 4. Risk-based verification

Choose checks according to the changed behavior. Use the repository's existing scripts and CI configuration.

### TypeScript, tests, and build

Available project commands include:
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run validate:character-assets` (also invoked by the build script)
- `npm run test:e2e -- --project=chromium-desktop`
- `npm run test:e2e -- --project=webkit-mobile`
- `npm run validate:precommit` (aggregate validation)

Do not claim a command passed unless it was actually run and its result was observed. Prefer fast local checks before pushing when a working environment is available; use CI for checks that cannot be run locally.

### Three.js runtime and character assets

For changes involving models, rigs, animation, positioning, or rendering, verify relevant items rather than relying on source inspection alone:
- GLB/GLTF requests return successfully from the intended same-origin asset path.
- Models contain expected meshes, skins, skeletons, and named animation clips.
- Model bounds are finite and non-zero; normalization produces intended world-space height, orientation, and ground contact.
- Skinned meshes retain valid skeleton bindings after cloning, parenting, and material changes.
- Idle, walk, run, attack, damage, and victory clips bind to the intended rig and transition without freezing or visible snapping.
- Character roots, model-local transforms, and animation roots do not cause drift, floating, or unintended scale multiplication.
- Shadows, materials, texture decoding, and lighting work in the actual scene.
- Loading failures remain observable and use a deliberate fallback; they must not silently replace the intended player or NPC with an unrelated placeholder.
- Existing assets are reused where suitable; source models are not overwritten and duplicate variants are not generated without a reason.

For scene/layout changes, inspect world-space positions, bounds, floor contact, collision volumes, camera target/offset, clipping, occlusion, and relative scale of characters to buildings and props. A screenshot or successful asset HTTP response alone does not prove correct placement.

### Input, camera, save data, and gameplay

For affected systems, test:
- Keyboard and touch/pointer input, pointer capture/release, and controls during dialogue or battle.
- Player movement, collision sliding, running, camera follow/zoom, resize, and mobile viewport behavior.
- Party follow spacing, facing direction, animation state, and transitions between exploration and battle.
- Save/load compatibility and validation without overwriting user progress.
- Error handling for unavailable assets, WebGL context loss, and unsupported browser features.

### Browser and device differences

- Run both Chromium desktop and WebKit mobile E2E when a change can affect shared gameplay or rendering.
- WebKit Playwright is a browser regression check, not proof that every physical iPhone/iOS version works.
- If physical-device behavior cannot be checked, state that explicitly and list remaining manual iPhone Safari checks.
- Do not infer visual correctness from type-checking, unit tests, asset-response status, or a headless test that does not inspect the relevant visual state.

## 5. Test integrity

- Do not weaken, skip, delete, or rewrite a test merely to make an implementation pass.
- Do not change expected behavior to match a broken implementation.
- Tests should verify intended user-visible behavior, not merely mirror internal implementation details.
- Investigate failures at their source. Do not suppress exceptions, ignore meaningful return values, or add broad fallbacks to hide errors.
- Distinguish pre-existing failures from regressions introduced by the current change.

## 6. Deployment and production verification

- A merged PR is not the same as a successful production deployment.
- Confirm CI belongs to the exact intended commit SHA and every required job completed successfully.
- Confirm the deploy workflow was triggered from the successful `main` CI run, deployed the same SHA, and completed successfully.
- Verify the production app and required static assets at the production origin when available tools permit it.
- If direct browser/device verification is unavailable, say so. Do not claim the production screen, controls, model appearance, or gameplay were checked.
- Keep these states separate in reports: merged, CI passed, deploy workflow passed, production assets served, browser smoke test passed, and physical-device verification completed.

## 7. Reporting

Every progress or completion report must distinguish:
- **Verified:** what was actually inspected or executed, with the relevant commit, PR, or run where useful.
- **Failed:** checks, tests, deployments, or observations that failed.
- **Not verified:** what could not be checked and why.
- **Inference / recommendation:** conclusions or next steps that are not yet proven.

Report the actual command or workflow and its observed result. Do not say "tested", "passed", "deployed", "fixed", or "confirmed" for work that was only planned, reviewed in source, or partially executed. Do not hide unresolved defects or imply CI success is equivalent to production correctness.

## 8. Human approval and responsibility

- Automated tests and AI review are evidence, not final human acceptance of a significant design or product decision.
- Explain material risks and trade-offs for changes affecting security, asset licensing/ownership, save compatibility, browser support, or core architecture.
- Ask the user to decide when a consequential assumption or out-of-scope change would materially affect the product.
- Require explicit authorization for destructive or irreversible actions and actions requiring the user's credentials, account permissions, or device.
- Routine PR merging is authorized only after all required checks pass, the PR is mergeable, and the expected head SHA still matches.
- List remaining human verification, especially physical iPhone Safari visual and interaction checks.
