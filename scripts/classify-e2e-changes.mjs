import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CORE_CHANGE = /^(?:src\/|index\.html$|package(?:-lock)?\.json$|turbo\.json$|tsconfig[^/]*\.json$|vite\.config\.|vitest\.config\.|playwright\.config\.|e2e\/|scripts\/|public\/|wrangler\.jsonc$|\.github\/workflows\/)/;

const RUNTIME_CHANGE = /^(?:src\/(?:main\.ts$|game\/|ui\/|style\.css$)|index\.html$|package(?:-lock)?\.json$|playwright\.config\.[^/]+$|e2e\/|public\/|vite\.config\.[^/]+$|wrangler\.jsonc$|\.github\/workflows\/ci\.yml$|scripts\/(?:copy-basis-transcoder|validate-character-assets|validate-gltf-assets|generate-character-assets-manifest|combine-character-animations|compress-character|inspect-character-assets|import_meshy_glb)\.(?:mjs|py)$)/;

const VISUAL_REVIEW_CHANGE = /^(?:src\/(?:main\.ts$|style\.css$|app\/(?:bootstrap\/|composition\/)|game\/(?:character\/|party\/|asset-component\.ts$|model-bounds\.ts$|asset-manager\.ts$|scene-lifecycle\.ts$)|ui\/(?:character-gallery\/|camera-zoom\/|game-controls\/))|index\.html$|wrangler\.jsonc$|public\/(?:assets\/characters\/|basis\/)|e2e\/smoke\.spec\.ts$|playwright\.config\.[^/]+$|package(?:-lock)?\.json$|vite\.config\.[^/]+$|scripts\/(?:copy-basis-transcoder|validate-character-assets|validate-gltf-assets|generate-character-assets-manifest|combine-character-animations|compress-character|inspect-character-assets)\.(?:mjs|py)$|\.github\/workflows\/ci\.yml$|\.github\/actions\/run-playwright-in-runtime\/action\.yml$|\.github\/ci\/playwright-runtime\.Dockerfile$)/;

export function classifyChangedPaths(paths) {
  const changedPaths = paths.filter((path) => path.length > 0);
  const runVisualReview = changedPaths.some((path) => VISUAL_REVIEW_CHANGE.test(path));
  return {
    runCore: changedPaths.some((path) => CORE_CHANGE.test(path)) || runVisualReview,
    runE2E: changedPaths.some((path) => RUNTIME_CHANGE.test(path)) || runVisualReview,
    runVisualReview
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const changedPaths = readFileSync(0, 'utf8').split(/\r?\n/);
  const result = classifyChangedPaths(changedPaths);
  process.stdout.write(
    'run_core=' + result.runCore + '\n' +
    'run_e2e=' + result.runE2E + '\n' +
    'run_visual_review=' + result.runVisualReview + '\n'
  );
}
