# Stacked Pull Request CI Trigger Design

## Intent
Run the repository's existing GitHub Actions CI for pull requests regardless of their base branch, including stacked PRs targeting another working branch. This closes the verification gap observed on PRs #289 and #290.

## Why
The current workflow only subscribes to pull requests whose base branch is `main`. Stacked PRs therefore receive no GitHub Actions validation, making it impossible to distinguish an intentionally failing TDD checkpoint from an untested change.

## Goals
- Keep the existing CI jobs, change classification, caching, fork safety conditions, and E2E/visual-review selection.
- Trigger the same workflow for pull requests targeting any base branch.
- Preserve the existing push trigger for `main`.

## Non-goals
- Change Cloudflare Workers Builds configuration or diagnose its build failures.
- Change CI job contents, test selection, caching, or concurrency.
- Run push CI on feature branches.

## Constraints
- GitHub Actions workflow semantics are authoritative.
- Fork PR protections for OIDC and GHCR publishing must remain unchanged.
- No new dependencies.
- Do not merge any PR while required checks are pending or failing.

## Approaches
1. **Remove the `pull_request.branches` filter (chosen).** GitHub then runs the existing workflow for pull requests to any base branch. This is the smallest and clearest change; job-level safeguards and change classification remain in place.
2. **Set `pull_request.branches: ['**']`.** This also includes branch names containing slashes, but adds an unnecessary filter where no filtering is wanted.
3. **Add a manual `workflow_dispatch` route.** This leaves stacked PR validation opt-in and easy to forget, so it does not close the observed gap.

## Design
Remove only the `branches: [main]` restriction under `pull_request`. Leave `push.branches: [main]` unchanged. Add a regression test to the existing Node test suite that reads `.github/workflows/ci.yml` and asserts that the `pull_request` event has no branch restriction. The test should fail against the current workflow and pass after the one-line trigger change.

## Acceptance
- A PR targeting `main` still creates a CI run.
- A PR targeting a non-main working branch creates a CI run.
- A push to `main` still creates a CI run; pushes to other branches do not.
- Existing workflow jobs and fork safety conditions remain unchanged.
- Exact-head required checks pass and review has no unresolved Critical or Important findings.
