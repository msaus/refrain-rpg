import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const mainSource = readFileSync(resolve(process.cwd(), 'src/main.ts'), 'utf8');

describe('World story marker composition', () => {
  it('uses the public World Props factory and keeps scene attachment in the application root', () => {
    expect(mainSource).toContain('  createStoryMarkerVisual,');
    expect(mainSource).not.toContain('function makeMarker(');

    expect(mainSource).toContain(
      "const forestMarker = createStoryMarkerVisual({ x: -9, z: -13, color: '#8de6b9' });"
    );
    expect(mainSource).toContain('scene.add(forestMarker.group);');
    expect(mainSource).toContain(
      "const ruinMarker = createStoryMarkerVisual({ x: 9, z: -19, color: '#a9a0ff' });"
    );
    expect(mainSource).toContain('scene.add(ruinMarker.group);');
  });

  it('keeps chapter availability in Game Story and scene writes/frame-loop animation in the application root', () => {
    expect(mainSource).toContain('resolveChapterWorldAvailability(state.chapterStage)');
    expect(mainSource).toContain('forestMarker.group.visible = worldAvailability.forestInvestigationUnlocked;');
    expect(mainSource).toContain('ruinMarker.group.visible = worldAvailability.ruinInvestigationUnlocked;');
    expect(mainSource).toContain('rize.visible = worldAvailability.rizeAvailable;');
    expect(mainSource).toContain('king.visible = worldAvailability.royalAreaAvailable;');
    expect(mainSource).toContain('kingCourt.visible = worldAvailability.royalAreaAvailable;');
    expect(mainSource).toContain('royalTown.visible = worldAvailability.royalAreaAvailable;');
    expect(mainSource).toContain('gran.visible = worldAvailability.granAvailable;');
    expect(mainSource).toContain('smithAnvil.visible = worldAvailability.royalAreaAvailable;');
    expect(mainSource).not.toContain('forestMarker.group.visible = state.chapterStage === 1;');
    expect(mainSource).not.toContain('ruinMarker.group.visible = state.chapterStage === 2;');
    expect(mainSource).toContain('marker.crystal.rotation.y += delta * (1 + index * 0.2);');
    expect(mainSource).toContain('marker.crystal.position.y = 1.65 + Math.sin(time * 2 + index) * 0.16;');
    expect(mainSource).toContain('marker.ring.rotation.z += delta * 0.3;');
  });
});
