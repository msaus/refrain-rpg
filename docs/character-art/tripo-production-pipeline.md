# Tripo character production pipeline

This document tracks the seven playable-character reference sheets and the
handoff plan for creating production 3D assets with Tripo.

## Current state

- Seven distinct 2D turnaround sheets have been generated in the Magnific
  Personal project at no credit cost.
- Each sheet has been split into four individual reference views in this order:
  **front, right, back, left**.
- These are draft art references, not approved final designs and not runtime
  meshes. Review all four views before 3D generation.
- No Tripo 3D model has been generated yet. The connected Magnific account has
  no 3D-generation credits available. Do not retry paid 3D generation until
  credits or a separate Tripo Studio entitlement are confirmed.
- Do not replace the existing procedural models in `src/game/party-models.ts`
  until generated GLB assets pass visual, rigging, performance, and gameplay
  checks.

## Character reference sheets and multi-view inputs

Each view link opens its individual image in Magnific. The four-view order is
front, right, back, left.

| Character | Distinctive design anchor | Turnaround sheet |
| --- | --- | --- |
| Leon | Athletic male swordfighter; swept black hair; asymmetric right pauldron; navy future-tech armor; cyan-edged sword | [Open sheet](https://www.magnific.com/app/creation/IfTSMm6tvE?utm_source=mcp&utm_medium=ai_connector) |
| Seria | Slender female healer; two long front braids; ash-rose hair; teal tunic; split mantle panels; resonance staff | [Open sheet](https://www.magnific.com/app/creation/KLa2feRkqp?utm_source=mcp&utm_medium=ai_connector) |
| Rize | Petite inventor; cyan bob; single oversized brass monocular goggle; purple cropped jacket; tool pack; mechanical gauntlet | [Open sheet](https://www.magnific.com/app/creation/u5o9IH4QLD?utm_source=mcp&utm_medium=ai_connector) |
| Gran | Broad, heavy male knight; close-cropped hair and beard; weathered blue-gray plate; tower shield; greatsword | [Open sheet](https://www.magnific.com/app/creation/xSunQ8mjfW?utm_source=mcp&utm_medium=ai_connector) |
| Gear | Non-humanoid low crawler machine; horizontal cyan sensor; exposed core; asymmetrical clamp; bronze/slate chassis | [Open sheet](https://www.magnific.com/app/creation/nV9Q60HYQD?utm_source=mcp&utm_medium=ai_connector) |
| Asha | Compact hunter; auburn ponytail; one-shoulder fur mantle; rust-red hide tunic; green trousers; quiver; twin daggers | [Open sheet](https://www.magnific.com/app/creation/XmYLctJBfo?utm_source=mcp&utm_medium=ai_connector) |
| Zelevan | Tall, slender male time mage; pale blue-white hair; asymmetric violet mantle; star embroidery; floating crystals; time staff | [Open sheet](https://www.magnific.com/app/creation/p8Grn8Dehw?utm_source=mcp&utm_medium=ai_connector) |

### Individual view links

| Character | Front | Right | Back | Left |
| --- | --- | --- | --- | --- |
| Leon | [Front](https://www.magnific.com/app/creation/yijXs00PW9?utm_source=mcp&utm_medium=ai_connector) | [Right](https://www.magnific.com/app/creation/bxhRayV5Y2?utm_source=mcp&utm_medium=ai_connector) | [Back](https://www.magnific.com/app/creation/5jvZfPvKxe?utm_source=mcp&utm_medium=ai_connector) | [Left](https://www.magnific.com/app/creation/UPKM1nYwny?utm_source=mcp&utm_medium=ai_connector) |
| Seria | [Front](https://www.magnific.com/app/creation/s7Hcb2fl8e?utm_source=mcp&utm_medium=ai_connector) | [Right](https://www.magnific.com/app/creation/791pxc9JAL?utm_source=mcp&utm_medium=ai_connector) | [Back](https://www.magnific.com/app/creation/yijXsVVPW9?utm_source=mcp&utm_medium=ai_connector) | [Left](https://www.magnific.com/app/creation/cpiqRCl0eP?utm_source=mcp&utm_medium=ai_connector) |
| Rize | [Front](https://www.magnific.com/app/creation/Sy5Vkn8Ub8?utm_source=mcp&utm_medium=ai_connector) | [Right](https://www.magnific.com/app/creation/s7HcbACl8e?utm_source=mcp&utm_medium=ai_connector) | [Back](https://www.magnific.com/app/creation/LwFWqAUswO?utm_source=mcp&utm_medium=ai_connector) | [Left](https://www.magnific.com/app/creation/EbB4879uuO?utm_source=mcp&utm_medium=ai_connector) |
| Gran | [Front](https://www.magnific.com/app/creation/dtnjWK0XSL?utm_source=mcp&utm_medium=ai_connector) | [Right](https://www.magnific.com/app/creation/p8Grn5Eehw?utm_source=mcp&utm_medium=ai_connector) | [Back](https://www.magnific.com/app/creation/fHdyBw3CDY?utm_source=mcp&utm_medium=ai_connector) | [Left](https://www.magnific.com/app/creation/s7Hcbzul8e?utm_source=mcp&utm_medium=ai_connector) |
| Gear | [Front](https://www.magnific.com/app/creation/gObTKWPSXO?utm_source=mcp&utm_medium=ai_connector) | [Right](https://www.magnific.com/app/creation/4RsogdD9Aa?utm_source=mcp&utm_medium=ai_connector) | [Back](https://www.magnific.com/app/creation/BhWs0xyoQR?utm_source=mcp&utm_medium=ai_connector) | [Left](https://www.magnific.com/app/creation/ovclTLh829?utm_source=mcp&utm_medium=ai_connector) |
| Asha | [Front](https://www.magnific.com/app/creation/TdR52H0VNR?utm_source=mcp&utm_medium=ai_connector) | [Right](https://www.magnific.com/app/creation/4RsogXp9Aa?utm_source=mcp&utm_medium=ai_connector) | [Back](https://www.magnific.com/app/creation/BhWs0jPoQR?utm_source=mcp&utm_medium=ai_connector) | [Left](https://www.magnific.com/app/creation/eIzxY10dqL?utm_source=mcp&utm_medium=ai_connector) |
| Zelevan | [Front](https://www.magnific.com/app/creation/3zwhJmIREY?utm_source=mcp&utm_medium=ai_connector) | [Right](https://www.magnific.com/app/creation/huD7ewcvqL?utm_source=mcp&utm_medium=ai_connector) | [Back](https://www.magnific.com/app/creation/P3LBlB642C?utm_source=mcp&utm_medium=ai_connector) | [Left](https://www.magnific.com/app/creation/yijXsXXPW9?utm_source=mcp&utm_medium=ai_connector) |

## Tripo settings recommendation

Primary target: **Tripo P2 / Smart Mesh**, using the four-view input for each
character. P2 is designed for game and real-time pipelines with native quad
topology; its published limits are up to 25,000 quads or 50,000 triangles.
Start with a conservative mesh budget and validate on the target mobile device.

Suggested first-pass settings:

- Input: four consistent views of one character (front/right/back/left).
- Output: GLB for the Three.js runtime; FBX if a rig/animation handoff needs
  further editing in a DCC tool.
- Topology: quad mesh where available, target up to 25,000 quads for a hero
  character; reduce further if mobile frame time or download size requires it.
- Textures: standard 2K first; use detailed/higher resolution only when the
  visible result justifies the memory and download cost.
- Keep the 2D sheet and the individual view files as source references.

For a hero model where the P2 preview cannot preserve fine details, evaluate
Tripo H3.1 for a high-detail source, then retopologize and re-texture before
runtime use. Do not ship a multi-million-polygon raw mesh to the web client.

Official references:
- [Tripo P2 model guide](https://developers.tripo3d.com/en/models/p2)
- [Tripo Studio image-to-3D and export guide](https://www.tripo3d.ai/ja/product-doc/studio/model-generation/image-to-3d)
- [Tripo API workflow overview](https://developers.tripo3d.com/en/docs/introduction)
- [Tripo auto-rigging](https://www.tripo3d.ai/features/ai-auto-rigging)

## Connecting Tripo Studio to ChatGPT

Tripo publishes an official Tripo Studio MCP integration for AI agents. Its
published guide says ChatGPT users can open the Plugins directory, search for
**Tripo AI**, install the plugin, and authorize it with their Tripo account.
The integration covers image/text-to-3D, Smart Mesh, texturing, rigging,
animation, and exports including GLB and FBX.

- [Tripo Studio MCP setup guide](https://www.tripo3d.ai/blog/tripo-studio-mcp)
- [Tripo Studio workspace](https://studio.tripo3d.ai/ja)

The current connected-plugin search in this ChatGPT environment did not return
a Tripo plugin, so do not assume it is connected. If the user can see Tripo AI
in their Plugins directory, they must install and authorize it first. After
authorization, verify that Tripo tools are actually available before starting
3D generation. Never request the user's Tripo password or API secret in chat.

## Rigging and integration

- Leon, Seria, Rize, Gran, Asha, and Zelevan are bipedal. Use the same
  coordinate convention and approximate ground height before replacing the
  procedural meshes.
- Gear is deliberately non-humanoid. Do not force a biped rig onto it. Treat
  the chassis, clamp, wheels/legs, sensor, and core as separate mechanical
  pivots or use a suitable mechanical rig.
- Keep the existing `createPartyModel()` path as a fallback until each GLB
  has passed import and animation checks.
- Place approved runtime assets under `public/assets/characters/` with stable
  names: `leon.glb`, `seria.glb`, `rize.glb`, `gran.glb`, `gear.glb`,
  `asha.glb`, and `zelevan.glb`.
- Load them through the existing Three.js `GLTFLoader`; use
  `SkeletonUtils.clone` for skinned instances.
- Validate material color space, texture loading, scale, ground contact,
  shadows, skeleton deformation, draw calls, mobile memory, and initial load
  time before switching the production path.
- Keep procedural models available as a safe fallback if a GLB fails to load.

## Acceptance checklist

- [ ] Each character has a reviewed four-view reference.
- [ ] Each generated model preserves its own silhouette, face/hair, outfit,
      signature equipment, and back details.
- [ ] All six humanoids pass biped rig deformation checks.
- [ ] Gear's mechanical parts move independently without humanoid deformation.
- [ ] GLB files load in the Three.js scene and on iPhone Safari.
- [ ] Mobile polygon/texture budgets and startup download size are acceptable.
- [ ] Idle, walk, attack, damage, and victory animation clips are tested.
- [ ] Only approved assets replace the procedural fallback.

## Next step

Use the first two available Tripo P2 trial generations on representative edge
cases: **Leon** as the standard bipedal party member and **Gear** as the
non-humanoid mechanical character. Inspect topology, materials, and GLB import
into the existing Three.js scene. This validates both the humanoid and
mechanical workflows before spending credits on the other five models. If the
Tripo Studio plan only permits one trial export, prioritize Leon first.
