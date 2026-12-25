# External character assets on Cloudflare R2

Playable party members, villagers and named story NPC bodies can load from externally hosted rigged GLB files. The repository retains distinct local character models as an immediate fallback; an external GLB replaces a visible fallback only after its skinned mesh, named locomotion clip and model bounds pass validation. Profession props and story-specific accessories remain separate scene attachments.

## Recommended setup: Cloudflare-managed r2.dev URL

No custom domain is required for development and preview. Use the R2 Public Development URL (https://pub-....r2.dev) until a production domain is available.

Important: Cloudflare explicitly limits r2.dev to development/non-production traffic. It can be throttled and does not provide the same cache, WAF or bot-management features as a custom domain. Do not treat it as the final production asset CDN. Once enabled, the bucket is publicly readable; anyone who knows an object URL can download that object. Do not store secrets, private user data or unpublished sensitive files in this bucket.

### Create and expose the bucket

1. Open https://dash.cloudflare.com/ and select R2 Object Storage.
2. Create a bucket named refrain-rpg-character-assets (or another unique name).
3. Open the bucket and select Settings.
4. Under Public Development URL, select Enable.
5. Confirm by typing allow and selecting Allow.
6. Confirm the settings page shows Public URL Access: Allowed and copy the displayed Public Bucket URL. It will look like https://pub-<unique-id>.r2.dev.
7. Do not create a CNAME pointing at the r2.dev URL. Cloudflare documents that as unsupported.

Cloudflare currently does not expose bucket object listings at the public URL root. Test a known object URL, for example https://pub-<id>.r2.dev/characters/leon.glb.

Official instructions: https://developers.cloudflare.com/r2/buckets/public-buckets/.

## R2 object layout

Upload these objects to the bucket, preserving exact lowercase paths:

    characters/leon.glb
    characters/seria.glb
    characters/rize.glb
    characters/gran.glb
    characters/gear.glb
    characters/asha.glb
    characters/zelevan.glb

    npcs/villager-male.glb
    npcs/villager-female.glb
    npcs/man-ranger.glb
    npcs/man-peasant.glb
    npcs/woman-ranger.glb
    npcs/woman-peasant.glb
    npcs/hair-male.glb
    npcs/hair-female.glb
    npcs/headgear-male.glb
    npcs/animation-source.glb

Set each GLB object's Content-Type to model/gltf-binary. Keep filenames and paths stable; the game constructs URLs from these names.

## CORS policy

In the bucket, open Settings → CORS Policy → Add CORS policy → JSON and paste the contents of r2-cors-policy.json in this directory.

This project uses publicly readable static GLB assets and browser GET/HEAD requests only. The policy intentionally permits any origin because the objects are public assets and preview/production origins may vary; CORS is not an access-control mechanism for public objects. Do not put private files in this bucket. The policy exposes ETag and Content-Length for browser diagnostics. If the game later adds authenticated/private asset requests, redesign this policy and delivery path rather than assuming CORS protects the files.

Cloudflare reference: https://developers.cloudflare.com/r2/buckets/cors/.

## Game build configuration

Copy .env.example to .env.local for local development and replace the placeholder with the exact Public Bucket URL from the R2 settings page:

    VITE_CHARACTER_ASSET_BASE_URL=https://pub-<your-bucket-id>.r2.dev

Do not append a trailing slash. Do not add /characters or /npcs; the runtime adds those path segments. The value is public client configuration, not a secret. Never put bucket credentials, API tokens or private keys in a VITE_* variable.

For GitHub Actions, add the same value as a repository Actions Variable named VITE_CHARACTER_ASSET_BASE_URL:
- Repository → Settings → Secrets and variables → Actions → Variables → New repository variable.
- Name: VITE_CHARACTER_ASSET_BASE_URL
- Value: the exact https://pub-....r2.dev URL.

GitHub Actions variables are made available to a workflow only when explicitly mapped into the build step, so map the variable in .github/workflows/deploy.yml. This URL is not secret and belongs in Variables, not Secrets.

## Upload and verification

1. Upload the seven party GLBs and ten NPC GLBs using the R2 dashboard Objects → Upload. Verify the resulting object keys exactly match the list above.
2. For each object, verify its details show the expected content type and that its public URL returns HTTP 200.
3. From a browser on the game origin, check DevTools Network for successful GLB requests and no CORS errors.
4. Run npm run verify:r2-assets after setting VITE_CHARACTER_ASSET_BASE_URL in the shell environment. This sends HEAD requests to every expected asset and reports missing/unreachable objects. A successful HEAD check does not replace loading the assets in the game.
5. Test the game in desktop Chrome and physical iPhone Safari. Check first load, lazy loading, animation clips, reload memory behavior and WebGL context recovery.

## Mixamo authoring

- Download each character With Skin, FBX Binary, in a T-pose.
- Download animation clips Without Skin, selecting the same character.
- Download locomotion clips with In Place enabled because game movement owns the world transform.
- Prefer compatible clips embedded in the character GLB. Separately stored clips must be retargeted to the exact target rig before runtime use.
- Preserve actual clip names. The runtime maps only clips that exist: Idle, Walk, Run, Attack, Hurt and Victory.
- Check bone names, rest pose, scale and track coverage before playback. Do not play a clip on a different skeleton just because both assets came from Mixamo.
- Gear uses a mechanical rig; do not apply a biped Mixamo skeleton.

## Optimization and QA

1. Inspect every GLB and animation file before optimizing. Record bounds, bone/node names, clip names, texture dimensions, file size and GPU memory.
2. Keep the source GLB. For rigged characters, start with the animated optimization preset; do not simplify away skeletons, animation tracks, attachment nodes or named parts.
3. Use KTX2/Basis only when the runtime has the matching transcoder configured. Meshopt is preferred for animated geometry; Draco does not replace animation compression.
4. Compare source and optimized renders from identical views and test every clip. Record measured download and GPU-memory savings.
5. Test on physical iPhone Safari: initial download, memory under reloads, animation transitions, touch input and WebGL context recovery.

## Runtime lifecycle

Each animated model instance owns one AnimationMixer. Skinned models are cloned with SkeletonUtils.clone. State changes crossfade between real clips; horizontal root motion is flattened for in-place gameplay. On unload, stop actions, uncache the mixer root, dispose geometries/materials/textures and remove the model.

The repository pins Three.js 0.160.0. Upstream THREE.Timer examples target r183+ and are not compatible with this pinned version, so the current Clock API is retained until a deliberate Three.js upgrade.
