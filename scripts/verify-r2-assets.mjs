const baseUrl = (process.env.VITE_CHARACTER_ASSET_BASE_URL ?? '').replace(/\\/+$/, '');

if (!baseUrl) {
  console.error('VITE_CHARACTER_ASSET_BASE_URL is required.');
  process.exit(1);
}

const assets = [
  'characters/leon.glb', 'characters/seria.glb', 'characters/rize.glb',
  'characters/gran.glb', 'characters/gear.glb', 'characters/asha.glb',
  'characters/zelevan.glb',
  'npcs/villager-male.glb', 'npcs/villager-female.glb', 'npcs/man-ranger.glb',
  'npcs/man-peasant.glb', 'npcs/woman-ranger.glb', 'npcs/woman-peasant.glb',
  'npcs/hair-male.glb', 'npcs/hair-female.glb', 'npcs/headgear-male.glb',
  'npcs/animation-source.glb'
];

let failed = 0;
for (const asset of assets) {
  try {
    const response = await fetch(`${baseUrl}/${asset}`, { method: 'HEAD', redirect: 'follow' });
    if (!response.ok) { failed++; console.error(`FAIL ${response.status} ${asset}`); continue; }
    const contentType = response.headers.get('content-type') ?? '(missing)';
    console.log(`OK   ${response.status} ${asset} [${contentType}]`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${asset}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
console.log(`Checked ${assets.length} assets; ${failed} failed.`);
if (failed > 0) process.exit(1);
