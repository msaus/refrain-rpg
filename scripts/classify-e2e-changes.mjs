import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CORE_CHANGE = /^(?:src\/|index\.html$|package(?:-lock)?\.json$|turbo\.json$|tsconfig[^/]*\.json$|vite\.config\.|vitest\.config\.|playwright\.config\.|e2e\/|scripts\/|public\/|wrangler\.jsonc$|\.github\/workflows\/)/;

const RUNTIME_CHANGE = /^(?:src\/(?:main\.ts$|game\/|ui\/|style\.css$)|index\.html$|package(?:-lock)?\.json$|playwright\.config\.[^/]+$|e2e\/|public\/|vite\.config\.[^/]+$|wrangler\.jsonc$|\.github\/workflows\/ci\.yml$|scripts\/(?:copy-basis-transcoder|validate-character-assets|validate-gltf-assets|generate-character-assets-manifest|combine-character-animations|compress-character|inspect-character-assets|import_meshy_glb)\.(?:mjs|py)$)/;

export function classifyChangedPaths(paths) {
  const changedPaths = paths.filter((path) => path.length > 0);
  return {
    runCore: changedPaths.some((path) => CORE_CHANGE.test(path)),
    runE2E: changedPaths.some((path) => RUNTIME_CHANGE.test(path))
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const changedPaths = readFileSync(0, 'utf8').split(/\r?\n/);
  const result = classifyChangedPaths(changedPaths);
  process.stdout.write(`run_core=${result.runCore}\nrun_e2e=${result.runE2E}\n`);
}
