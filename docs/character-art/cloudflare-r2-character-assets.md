# External character assets on Cloudflare R2

Playable party members, villagers and named story NPC bodies load from externally hosted rigged GLB files. Runtime character bodies are not assembled from Three.js primitives. Profession props and story-specific accessories remain separate scene attachments.

## R2 object layout

Upload the following objects to a public R2 bucket or a custom domain in front of it:

```text
characters/leon.glb
characters/seria.glb
characters/rize.glb
characters/gran.glb
characters/gear.glb
characters/asha.glb
characters/zelevan.glb
```

Set the Vite build variable to the HTTPS public origin, without a trailing slash:

```dotenv
VITE_CHARACTER_ASSET_BASE_URL=https://assets.example.com
```

The runtime requests `{base}/characters/{id}.glb` for the seven playable party members and `{base}/npcs/{name}.glb` for village residents and named story NPCs. This value is public client configuration, not a secret. Never put bucket credentials or private tokens in a Vite variable.

NPC object names:

```text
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
```

## CORS and Cloudflare delivery

Configure R2 CORS to allow GET and HEAD from the production game origin and the preview origins used for testing. Expose ETag and Content-Length. Serve GLB as `model/gltf-binary` and use HTTPS. Large character binaries remain in R2; Cloudflare Pages/Workers continues to serve the Vite `dist/` output. The browser loads the GLB files directly; a Worker proxy is not required.

## Mixamo authoring

- Download each character **With Skin**, FBX Binary, in a T-pose.
- Download animation clips **Without Skin**, selecting the same character.
- Download locomotion clips with **In Place** enabled because game movement owns the world transform.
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
