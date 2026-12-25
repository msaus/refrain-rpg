const baseUrl = (process.env.VITE_CHARACTER_ASSET_BASE_URL ?? '').replace(/\\/+$/, '');

if (!baseUrl) {
  console.error('VITE_CHARACTER_ASSET_BASE_URL is required.');
  process.exit(1);
}

const assets = ['characters/leon.glb'];
let failed = 0;

for (const asset of assets) {
  try {
    const response = await fetch(`${baseUrl}/${asset}`, { method: 'HEAD', redirect: 'follow' });
    if (!response.ok) {
      failed++;
      console.error(`FAIL ${response.status} ${asset}`);
      continue;
    }
    const contentType = response.headers.get('content-type') ?? '(missing)';
    console.log(`OK   ${response.status} ${asset} [${contentType}]`);
    if (!contentType.includes('model/gltf-binary') && !contentType.includes('application/octet-stream')) {
      failed++;
      console.error(`FAIL unexpected Content-Type for ${asset}: ${contentType}`);
    }
  } catch (error) {
    failed++;
    console.error(`FAIL ${asset}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

console.log(`Checked ${assets.length} Leon asset; ${failed} failed.`);
if (failed > 0) process.exit(1);
