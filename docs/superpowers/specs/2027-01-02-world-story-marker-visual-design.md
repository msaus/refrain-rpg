# World Story Marker Visual Factory Design

Date: 2027-01-02
Issue: #362

## Intent

Move only the reusable visual construction for forest/ruins story markers out of the application composition root and into the existing World Props feature. Keep the story marker's appearance and live behavior unchanged.

## Current behavior

`src/main.ts:2086` defines `makeMarker(x, z, color)`. It creates a group positioned in world space, adds a horizontal torus ring, a translucent cylinder beam, and an emissive octahedron crystal, then adds the group to the global scene. The application retains the returned `group`, `ring`, and `crystal` handles.

The factory is used for two authored locations: forest (green) and ruins (violet). Stage-based visibility is owned by `updateHud()`; the animation loop rotates the crystal, bobs it vertically and rotates the ring.

## Selected design

Add `createStoryMarkerVisual({ x, z, color })` in `src/game/world/props/story-marker.ts`.

It returns:
- `group: THREE.Group` — positioned at `(x, 0, z)`, detached from any scene.
- `ring: THREE.Mesh` — the returned torus used by the existing animation loop.
- `crystal: THREE.Mesh` — the returned octahedron used by the existing animation loop.

The beam remains a child of the group but does not require a returned handle. The factory creates meshes with `castShadow = true` and `receiveShadow = true`, matching the existing `addMesh` helper.

## Exact visual invariants

- Ring: `TorusGeometry(0.72, 0.07, 10, 36)`; position `(0, 0.18, 0)`; rotation.x `-Math.PI / 2`; Standard material with `color = emissive = input.color`, emissive intensity `0.7`.
- Beam: `CylinderGeometry(0.035, 0.16, 2.2, 12, 1, true)`; position `(0, 1.2, 0)`; Basic material with `transparent = true`, opacity `0.14`, DoubleSide.
- Crystal: `OctahedronGeometry(0.4)`; position `(0, 1.65, 0)`; Standard material with color `#e4fbff`, emissive `input.color`, emissive intensity `1.5`, metalness `0.3`.
- Group: position `(input.x, 0, input.z)`; no parent after creation.

## Ownership constraints

- World Props owns the detached Three.js marker geometry/material/group construction.
- `main.ts` owns `scene.add(marker.group)`, the forest/ruins coordinates and colors, chapter-stage visibility, and animation updates.
- Do not move marker animation, story state, proximity/interaction, collision, or scene lifecycle into Props.
- Preserve resource ownership: the attached marker remains part of the main scene's existing lifetime; tests dispose their own geometry/material resources.

## Approaches considered

1. **Detached visual factory in World Props — selected.** A narrow visual builder reuses the current feature boundary and lets main keep scene, story and animation ownership.
2. Move all marker visibility/animation updates into Props — rejected because that would couple a reusable world visual to the application frame loop and chapter state.
3. Inject main's `addMesh` primitive — rejected because it creates a dependency from the feature back into the composition root solely for three simple meshes.

## Verification

- RED imports the missing named export from `./index`; exact-head CI must report only TS2305.
- GREEN tests verify detachment, group position, exact mesh geometry/material/local transforms, shadow flags and returned ring/crystal handles.
- The World and Props public entries re-export the new API.
- Application integration replaces only the visual-construction code; `scene.add`, stage visibility, and animation updates remain in `main.ts`.
- Run typecheck, focused tests, all unit tests, production build and exact-head CI.
