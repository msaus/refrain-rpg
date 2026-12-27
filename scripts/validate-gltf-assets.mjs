import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import validator from 'gltf-validator';

const PARTY_IDS = ['leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'];

export async function validateGltfAssets(assetPaths = PARTY_IDS.map(
  (id) => ({ id, path: `public/assets/characters/${id}.glb` })
)) {
  const assets = [];
  let failed = false;

  for (const asset of assetPaths) {
    try {
      const bytes = await readFile(asset.path);
      const report = await validator.validateBytes(
        new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength),
        { uri: asset.path, format: 'glb', writeTimestamp: false, maxIssues: 0 }
      );
      const counts = report.issues;
      const result = {
        id: asset.id ?? basename(asset.path),
        path: asset.path,
        errors: counts.numErrors,
        warnings: counts.numWarnings,
        infos: counts.numInfos,
        hints: counts.numHints,
        messages: counts.messages
      };
      assets.push(result);
      if (result.errors > 0) failed = true;
    } catch (error) {
      failed = true;
      assets.push({
        id: asset.id ?? basename(asset.path),
        path: asset.path,
        errors: 1,
        warnings: 0,
        infos: 0,
        hints: 0,
        messages: [{ code: 'VALIDATION_FAILED', message: error instanceof Error ? error.message : String(error), severity: 0 }]
      });
    }
  }

  return {
    validatorVersion: validator.version(),
    assets,
    summary: {
      assetCount: assets.length,
      errors: assets.reduce((sum, asset) => sum + asset.errors, 0),
      warnings: assets.reduce((sum, asset) => sum + asset.warnings, 0),
      infos: assets.reduce((sum, asset) => sum + asset.infos, 0),
      hints: assets.reduce((sum, asset) => sum + asset.hints, 0)
    },
    failed
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const selectedIndex = process.argv.indexOf('--asset');
  const selected = selectedIndex >= 0 ? process.argv[selectedIndex + 1] : null;
  const paths = selected
    ? [{ id: basename(selected), path: selected }]
    : PARTY_IDS.map((id) => ({ id, path: `public/assets/characters/${id}.glb` }));
  const result = await validateGltfAssets(paths);
  console.log(JSON.stringify(result, null, 2));
  if (result.failed) {
    const failures = result.assets
      .filter((asset) => asset.errors > 0)
      .map((asset) => {
        const details = asset.messages.map((message) => message.message).join('; ');
        return `- ${asset.path}: ${details}`;
      });
    console.error([
      `Khronos glTF validation failed: ${result.summary.errors} error(s).`,
      ...failures
    ].join('\\n'));
    process.exitCode = 1;
  } else {
    console.error(`Khronos glTF validation complete: ${result.summary.assetCount} assets, 0 errors, ${result.summary.warnings} warning(s), ${result.summary.infos} info(s).`);
  }
}
