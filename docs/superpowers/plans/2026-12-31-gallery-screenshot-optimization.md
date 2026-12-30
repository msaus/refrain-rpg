# Gallery Screenshot Optimization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make character-gallery E2E review captures consistently 960×675 pixels and reduce artifact bytes without adding dependencies.

**Architecture:** Keep the existing canvas-only clipped page screenshot, set the visual-review viewport to the same 64:45 aspect ratio at 960×675, and use Playwright's JPEG encoder at quality 90 with CSS-pixel scaling. This avoids a post-processing library and keeps the camera aspect ratio unchanged.

**Tech Stack:** TypeScript, Playwright Test, Node.js built-ins.

**Spec:** Issue #224 — https://github.com/msaus/refrain-rpg/issues/224

## Global Constraints

- Keep the capture cropped to the WebGL canvas.
- Preserve the existing 64:45 composition ratio (1280×900 to 960×675).
- Do not add an image-processing dependency.
- Keep the screenshot helper independent of unrelated E2E tests.

## Review Focus

- Canvas bounds differ from the expected viewport: fail with a useful diagnostic instead of silently producing variable dimensions.
- Device scale factor changes: use CSS scaling so the output is not multiplied by DPR.
- Canvas is hidden or has zero dimensions: preserve the existing visibility failure.
- JPEG quality option is ignored or invalid: verify the saved artifact is a valid JPEG.
- Responsive layout changes at the smaller viewport: inspect representative gallery frames before accepting the change.

---

### Task 1: Assert fixed gallery screenshot dimensions

**Files:**
- Modify: `e2e/smoke.spec.ts`

- [ ] Add a focused assertion that visual-review capture uses a 960×675 canvas rectangle.
- [ ] Run the targeted visual-review E2E test and confirm the new assertion fails against the current 1280×900 setup for the expected dimension mismatch.

### Task 2: Implement fixed-size optimized capture

**Files:**
- Modify: `e2e/smoke.spec.ts`

- [ ] Set the visual-review viewport to 960×675 before the game starts.
- [ ] Keep canvas clipping and use `scale: 'css'`, `type: 'jpeg'`, and `quality: 90` in `page.screenshot()`.
- [ ] Run the visual-review groups and verify captured artifacts are 960×675 JPEGs.
- [ ] Compare representative artifact byte sizes with the previous PNG capture; record the observed difference in the PR.

### Task 3: Final verification

- [ ] Run typecheck, unit tests, production build, and relevant visual-review E2E groups.
- [ ] Inspect the diff and ensure no runtime dependency or unrelated behavior changed.
- [ ] Confirm CI is green for the exact PR head before considering merge.
