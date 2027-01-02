import { builtinModules } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { collectModuleReferences, findDependencyCycles } from '../../scripts/architecture-boundaries';

const projectRoot = process.cwd();
const sourceRoot = resolve(projectRoot, 'src');
const gameRoot = resolve(sourceRoot, 'game');
const pureModulePaths = new Set([
  'src/game/dialogue/index.ts',
  'src/game/dialogue/dialogue-line.ts',
  'src/game/dialogue/opening-lines.ts',
  'src/game/story/arrival-dialogue.ts',
  'src/game/story/chapter-progression.ts',
  'src/game/story/chapter-proximity.ts',
  'src/game/story/chapter-world-availability.ts',
  'src/game/story/index.ts',
  'src/game/battle/atb-system.ts',
  'src/game/battle/battle-ai.ts',
  'src/game/battle/battle-encounter.ts',
  'src/game/battle/battle-system.ts',
  'src/game/battle/monster-data.ts',
  'src/game/state/index.ts',
  'src/game/party/follow.ts',
  'src/game/character/designs.ts',
  'src/game/character/villager-appearances.ts',
  'src/game/world/collision/circle-query.ts',
  'src/game/world/residents/patrol.ts',
  'src/game/world/residents/gestures.ts',
  'src/game/world/residents/animation-mode.ts',
  'src/game/world/buildings/interior-transition.ts',
  'src/game/world/terrain/height.ts',
  'src/ui/character-gallery/camera-framing.ts'
].map((path) => resolve(projectRoot, path)));
const featureEntrypoints = [{
  directory: resolve(gameRoot, 'dialogue'),
  entry: resolve(gameRoot, 'dialogue/index.ts')
}, {
  directory: resolve(gameRoot, 'battle'),
  entry: resolve(gameRoot, 'battle/index.ts')
}, {
  directory: resolve(gameRoot, 'state'),
  entry: resolve(gameRoot, 'state/index.ts')
}, {
  directory: resolve(gameRoot, 'character'),
  entry: resolve(gameRoot, 'character/index.ts')
}, {
  directory: resolve(gameRoot, 'party'),
  entry: resolve(gameRoot, 'party/index.ts')
}, {
  directory: resolve(gameRoot, 'world'),
  entry: resolve(gameRoot, 'world/index.ts')
}, {
  directory: resolve(gameRoot, 'world/trees'),
  entry: resolve(gameRoot, 'world/trees/index.ts')
}, {
  directory: resolve(gameRoot, 'world/props'),
  entry: resolve(gameRoot, 'world/props/index.ts')
}, {
  directory: resolve(gameRoot, 'world/residents'),
  entry: resolve(gameRoot, 'world/residents/index.ts')
}, {
  directory: resolve(gameRoot, 'world/terrain'),
  entry: resolve(gameRoot, 'world/terrain/index.ts')
}, {
  directory: resolve(gameRoot, 'world/buildings'),
  entry: resolve(gameRoot, 'world/buildings/index.ts')
}, {
  directory: resolve(sourceRoot, 'app/world/chapter-interaction'),
  entry: resolve(sourceRoot, 'app/world/chapter-interaction/index.ts')
}, {
  directory: resolve(sourceRoot, 'app/composition'),
  entry: resolve(sourceRoot, 'app/composition/index.ts')
}, {
  directory: resolve(sourceRoot, 'app/persistence/local-game-save'),
  entry: resolve(sourceRoot, 'app/persistence/local-game-save/index.ts')
}, {
  directory: resolve(sourceRoot, 'app/narrative/dialogue-session'),
  entry: resolve(sourceRoot, 'app/narrative/dialogue-session/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/character-gallery'),
  entry: resolve(sourceRoot, 'ui/character-gallery/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/battle'),
  entry: resolve(sourceRoot, 'ui/battle/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/narrative'),
  entry: resolve(sourceRoot, 'ui/narrative/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/hud'),
  entry: resolve(sourceRoot, 'ui/hud/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/camera-zoom'),
  entry: resolve(sourceRoot, 'ui/camera-zoom/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/game-controls'),
  entry: resolve(sourceRoot, 'ui/game-controls/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/save-load-controls'),
  entry: resolve(sourceRoot, 'ui/save-load-controls/index.ts')
}, {
  directory: resolve(sourceRoot, 'ui/message-toast'),
  entry: resolve(sourceRoot, 'ui/message-toast/index.ts')
}, {
  directory: resolve(gameRoot, 'story'),
  entry: resolve(gameRoot, 'story/index.ts')
}];

const config = ts.readConfigFile(resolve(projectRoot, 'tsconfig.app.json'), ts.sys.readFile);
if (config.error) {
  throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
}
const compilerOptions = ts.parseJsonConfigFileContent(config.config, ts.sys, projectRoot).options;

const forbiddenPackages = new Set([
  'camera-controls',
  'fs',
  'path',
  'url',
  'os',
  'worker_threads',
  'child_process',
  'vitest',
  'typescript',
  '@playwright/test'
]);
const nodeBuiltinPackages = new Set(
  builtinModules.map((specifier) => specifier.replace(/^node:/, '').split('/')[0])
);

const forbiddenGlobals = new Set([
  'window',
  'document',
  'navigator',
  'Window',
  'Document',
  'Navigator',
  'HTMLImageElement',
  'DOMParser',
  'MutationObserver',
  'ResizeObserver',
  'CanvasRenderingContext2D',
  'WebGLRenderingContext',
  'AudioContext',
  'URL',
  'URLSearchParams',
  'process',
  'Buffer',
  'localStorage',
  'sessionStorage',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'setTimeout',
  'setInterval',
  'clearTimeout',
  'clearInterval',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'Worker',
  'ImageBitmap',
  'HTMLElement',
  'HTMLCanvasElement',
  'WebGLRenderer',
  'performance',
  'console',
  'globalThis'
]);

function isWithin(directory: string, candidate: string): boolean {
  const path = relative(directory, candidate);
  return path === '' || (path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path));
}

function resolveModule(specifier: string, importer: string): string | undefined {
  const resolved = ts.resolveModuleName(specifier, importer, compilerOptions, ts.sys).resolvedModule?.resolvedFileName;
  return resolved ? resolve(resolved) : undefined;
}

function isForbiddenPackage(specifier: string): boolean {
  const packageRoot = specifier.replace(/^node:/, '').split('/')[0];
  return specifier === '<non-literal>'
    || specifier === 'three'
    || specifier.startsWith('three/')
    || [...forbiddenPackages].some((root) => specifier === root || specifier.startsWith(root + '/'))
    || specifier.startsWith('node:')
    || nodeBuiltinPackages.has(packageRoot)
    || specifier === '@pixiv/three-vrm'
    || specifier.startsWith('@pixiv/three-vrm/')
    || specifier === '@gltf-transform'
    || specifier.startsWith('@gltf-transform/');
}

function isPropertyName(node: ts.Identifier): boolean {
  const parent = node.parent;
  return (ts.isPropertyAccessExpression(parent) && parent.name === node)
    || (ts.isImportSpecifier(parent) && (parent.propertyName === node || parent.name === node))
    || (ts.isImportClause(parent) && parent.name === node)
    || (ts.isNamespaceImport(parent) && parent.name === node)
    || (ts.isExportSpecifier(parent) && (parent.propertyName === node || parent.name === node))
    || (ts.isPropertyAssignment(parent) && parent.name === node)
    || (ts.isPropertyDeclaration(parent) && parent.name === node)
    || (ts.isMethodDeclaration(parent) && parent.name === node)
    || (ts.isPropertySignature(parent) && parent.name === node)
    || (ts.isMethodSignature(parent) && parent.name === node);
}

function isProjectLocalModule(resolved: string, specifier: string): boolean {
  if (specifier.startsWith('.')) return true;
  const projectRelativePath = relative(projectRoot, resolved);
  const isInsideProject = projectRelativePath === ''
    || (projectRelativePath !== '..' && !projectRelativePath.startsWith('..' + sep) && !isAbsolute(projectRelativePath));
  return isInsideProject && !projectRelativePath.split(sep).includes('node_modules');
}

function findForbiddenDependencies(sourceText: string, fileName: string): string[] {
  const violations: string[] = [];
  for (const reference of collectModuleReferences(sourceText, fileName)) {
    if (isForbiddenPackage(reference.specifier)) {
      violations.push(reference.kind + ' "' + reference.specifier + '"');
      continue;
    }
    const resolved = resolveModule(reference.specifier, fileName);
    if (resolved && isWithin(sourceRoot, resolved) && !pureModulePaths.has(resolved)) {
      violations.push(
        reference.kind + ' "' + reference.specifier + '" resolves to non-pure source module "' +
          relative(projectRoot, resolved) + '"'
      );
    } else if (resolved && !isWithin(sourceRoot, resolved) && isProjectLocalModule(resolved, reference.specifier)) {
      violations.push(
        reference.kind + ' "' + reference.specifier + '" resolves outside source tree "' +
          relative(projectRoot, resolved) + '"'
      );
    }
  }

  const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);
  const globals = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (ts.isIdentifier(node) && forbiddenGlobals.has(node.text) && !isPropertyName(node)) {
      globals.add(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  for (const globalName of globals) {
    violations.push('browser/runtime global "' + globalName + '"');
  }
  return violations;
}

function listTypeScriptFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = resolve(directory, entry.name);
    if (entry.isDirectory()) return listTypeScriptFiles(absolute);
    if (!/\.tsx?$/.test(entry.name) || entry.name.endsWith('.d.ts')) return [];
    return [absolute];
  });
}

function buildProductionDependencyGraph(): Map<string, string[]> {
  const files = listTypeScriptFiles(sourceRoot).filter((file) => !file.endsWith('.test.ts'));
  const graph = new Map<string, string[]>();
  for (const file of files) {
    const dependencies = collectModuleReferences(readFileSync(file, 'utf8'), file)
      .map((reference) => resolveModule(reference.specifier, file))
      .filter((resolved): resolved is string => Boolean(resolved))
      .filter((resolved) => isWithin(sourceRoot, resolved) && !resolved.endsWith('.test.ts') && !resolved.endsWith('.d.ts'));
    graph.set(file, dependencies);
  }
  return graph;
}

let cachedFeatureDeepImports: string[] | undefined;

function findFeatureDeepImports(): string[] {
  if (cachedFeatureDeepImports) return cachedFeatureDeepImports;

  const violations: string[] = [];
  for (const file of listTypeScriptFiles(sourceRoot)) {
    const references = collectModuleReferences(readFileSync(file, 'utf8'), file);
    for (const feature of featureEntrypoints) {
      if (isWithin(feature.directory, file)) continue;
      for (const reference of references) {
        const resolved = resolveModule(reference.specifier, file);
        if (!resolved || !isWithin(feature.directory, resolved)) continue;
        const featureName = relative(gameRoot, feature.directory).split(sep).pop() ?? '';
        const segments = reference.specifier.replace(/\\/g, '/').split('/');
        const featureIndex = segments.lastIndexOf(featureName);
        const usesDeepSpecifier = featureIndex >= 0 && featureIndex < segments.length - 1;
        if (resolved !== feature.entry || usesDeepSpecifier) {
          violations.push(relative(projectRoot, file) + ' imports internal feature path "' + reference.specifier + '"');
        }
      }
    }
  }
  cachedFeatureDeepImports = violations;
  return cachedFeatureDeepImports;
}

describe('architecture dependency boundaries', () => {
  it('detects static, re-export, import-type, dynamic, and require dependencies', () => {
    const source = [
      "import type { Object3D } from 'three';",
      "export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';",
      "type Texture = import('three').Texture;",
      "const lazy = import('camera-controls');",
      "import { CameraControls } from 'camera-controls/helpers';",
      "const legacy = require('node:fs');",
      'const unresolvedImport = import(moduleName);',
      'const unresolvedRequire = require(moduleName);',
      "import LegacyPath = require('node:path');"
    ].join('\n');
    expect(collectModuleReferences(source, 'fixture.ts').map(({ specifier, kind }) => [specifier, kind])).toEqual([
      ['three', 'import'],
      ['three/addons/loaders/GLTFLoader.js', 'export'],
      ['three', 'import-type'],
      ['camera-controls', 'dynamic-import'],
      ['camera-controls/helpers', 'import'],
      ['node:fs', 'require'],
      ['<non-literal>', 'dynamic-import'],
      ['<non-literal>', 'require'],
      ['node:path', 'require']
    ]);
  });

  it('detects dependency cycles and reports the complete cycle path', () => {
    const graph = new Map([
      ['a.ts', ['b.ts']],
      ['b.ts', ['c.ts']],
      ['c.ts', ['a.ts']]
    ]);
    expect(findDependencyCycles(graph)).toEqual([['a.ts', 'b.ts', 'c.ts', 'a.ts']]);
  });

  it('rejects rendering, browser, loader, and infrastructure dependencies in pure game modules', () => {
    const fixture = [
      "import * as THREE from 'three';",
      "export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';",
      "type Texture = import('three').Texture;",
      "const lazy = import('camera-controls');",
      "import { CameraControls } from 'camera-controls/helpers';",
      "const legacy = require('node:fs');",
      'const unresolvedImport = import(moduleName);',
      'const unresolvedRequire = require(moduleName);',
      'window.location.href;'
    ].join('\n');
    expect(findForbiddenDependencies(fixture, resolve(gameRoot, 'battle/battle-ai.ts'))).toEqual([
      'import "three"',
      'export "three/addons/loaders/GLTFLoader.js"',
      'import-type "three"',
      'dynamic-import "camera-controls"',
      'import "camera-controls/helpers"',
      'require "node:fs"',
      'dynamic-import "<non-literal>"',
      'require "<non-literal>"',
      'browser/runtime global "window"'
    ]);
  });

  it('rejects a relative dependency on a non-pure source module', () => {
    const fixture = "import { AssetManager } from './asset-manager';";
    expect(findForbiddenDependencies(fixture, resolve(gameRoot, 'battle-ai.ts'))).toEqual([
      'import "./asset-manager" resolves to non-pure source module "src/game/asset-manager.ts"'
    ]);
  });

  it('rejects relative dependencies that resolve outside the source tree', () => {
    const fixture = "import { collectModuleReferences } from '../../scripts/architecture-boundaries';";
    expect(findForbiddenDependencies(fixture, resolve(gameRoot, 'battle-ai.ts'))).toEqual([
      'import "../../scripts/architecture-boundaries" resolves outside source tree "scripts/architecture-boundaries.ts"'
    ]);
  });

  it('rejects imports from pure modules into application composition', () => {
    const fixture = "import '../main';";
    expect(findForbiddenDependencies(fixture, resolve(gameRoot, 'battle-ai.ts'))).toEqual([
      'import "../main" resolves to non-pure source module "src/main.ts"'
    ]);
  });

  it('rejects Node.js built-in subpath imports in pure modules', () => {
    const fixture = [
      "import { readFile } from 'node:fs/promises';",
      "import { normalize } from 'path/posix';",
      "import { setTimeout as delay } from 'timers/promises';"
    ].join('\n');
    expect(findForbiddenDependencies(fixture, resolve(gameRoot, 'battle/battle-ai.ts'))).toEqual([
      'import "node:fs/promises"',
      'import "path/posix"',
      'import "timers/promises"'
    ]);
  });

  it('does not confuse a domain Element type with the browser Element API', () => {
    const fixture = "export type Element = 'fire' | 'water'; const attackElement: Element = 'fire';";
    expect(findForbiddenDependencies(fixture, resolve(gameRoot, 'battle/monster-data.ts'))).toEqual([]);
  });

  it('registers chapter proximity as a pure Game Story module', () => {
    expect(pureModulePaths.has(resolve(projectRoot, 'src/game/story/chapter-proximity.ts'))).toBe(true);
  });

  it('registers the Game Battle encounter state machine as a pure module', () => {
    expect(pureModulePaths.has(resolve(projectRoot, 'src/game/battle/battle-encounter.ts'))).toBe(true);
  });

  it('keeps current pure rules and state modules independent from rendering and infrastructure', () => {
    const violations = [...pureModulePaths].flatMap((file) =>
      findForbiddenDependencies(readFileSync(file, 'utf8'), file).map((violation) =>
        relative(projectRoot, file) + ': ' + violation
      )
    );
    expect(violations).toEqual([]);
  });

  it('keeps the Game Story feature behind its public entry point and independent from runtime', () => {
    const storyDirectory = resolve(gameRoot, 'story');
    const storyEntry = resolve(storyDirectory, 'index.ts');
    const storyProductionFiles = listTypeScriptFiles(storyDirectory)
      .filter((file) => !file.endsWith('.test.ts'));
    const violations = storyProductionFiles.flatMap((file) =>
      findForbiddenDependencies(readFileSync(file, 'utf8'), file).map((violation) =>
        relative(projectRoot, file) + ': ' + violation
      )
    );
    expect(violations).toEqual([]);
    expect(featureEntrypoints).toContainEqual({
      directory: storyDirectory,
      entry: storyEntry
    });

    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const storyImport = mainReferences.find((reference) => reference.specifier === './game/story');
    expect(storyImport).toBeDefined();
    expect(resolveModule(storyImport!.specifier, mainFile)).toBe(storyEntry);
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain(
      './game/story/chapter-progression'
    );
  });

  it('keeps the Dialogue feature behind its public directory entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const dialogueImport = mainReferences.find((reference) => reference.specifier === './game/dialogue');
    expect(dialogueImport).toBeDefined();
    expect(resolveModule(dialogueImport!.specifier, mainFile)).toBe(featureEntrypoints[0].entry);
    expect(findFeatureDeepImports()).toEqual([]);
  }, 15_000);

  it('keeps the Battle feature behind its public directory entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const battleImport = mainReferences.find((reference) => reference.specifier === './game/battle');
    expect(battleImport).toBeDefined();
    expect(resolveModule(battleImport!.specifier, mainFile)).toBe(featureEntrypoints[1].entry);
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('keeps the State feature behind its public directory entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const stateImport = mainReferences.find((reference) => reference.specifier === './game/state');
    expect(stateImport).toBeDefined();
    expect(resolveModule(stateImport!.specifier, mainFile)).toBe(featureEntrypoints[2].entry);
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('keeps the Character feature behind its public directory entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const characterImport = mainReferences.find((reference) => reference.specifier === './game/character');
    expect(characterImport).toBeDefined();
    expect(resolveModule(characterImport!.specifier, mainFile)).toBe(featureEntrypoints[3].entry);
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./game/party-models');
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./game/external-character-runtime');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('keeps Party fallback model assembly behind Party and depends one-way on Character', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const partyImport = mainReferences.find((reference) => reference.specifier === './game/party');

    expect(partyImport).toBeDefined();
    expect(resolveModule(partyImport!.specifier, mainFile)).toBe(resolve(gameRoot, 'party/index.ts'));
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(gameRoot, 'party'),
      entry: resolve(gameRoot, 'party/index.ts')
    });
    const mainImportSpecifiers = mainReferences.map(({ specifier }) => specifier);
    expect(mainImportSpecifiers).not.toContain('./game/character/party-models');
    expect(mainImportSpecifiers).not.toContain('./game/party/party-models');

    const partyIndex = readFileSync(resolve(gameRoot, 'party/index.ts'), 'utf8');
    expect(partyIndex).toContain("export { createPartyModel } from './party-models';");

    const characterEntry = resolve(gameRoot, 'character/index.ts');
    const characterEntryReferences = collectModuleReferences(
      readFileSync(characterEntry, 'utf8'),
      characterEntry
    );
    expect(characterEntryReferences.map(({ specifier }) => specifier)).not.toContain('./party-models');

    const partyModelsFile = resolve(gameRoot, 'party/party-models.ts');
    const partyReferences = collectModuleReferences(readFileSync(partyModelsFile, 'utf8'), partyModelsFile);
    const characterImport = partyReferences.find((reference) => reference.specifier === '../character');
    expect(characterImport).toBeDefined();
    expect(resolveModule(characterImport!.specifier, partyModelsFile)).toBe(characterEntry);
    expect(partyReferences.map(({ specifier }) => specifier)).not.toContain('../character/designs');
    expect(partyReferences.map(({ specifier }) => specifier)).not.toContain('../character/leon-protagonist');

    const characterProductionFiles = listTypeScriptFiles(resolve(gameRoot, 'character'))
      .filter((file) => !file.endsWith('.test.ts'));
    const reverseDependencies = characterProductionFiles.flatMap((file) =>
      collectModuleReferences(readFileSync(file, 'utf8'), file)
        .map((reference) => resolveModule(reference.specifier, file))
        .filter((resolved): resolved is string => Boolean(resolved))
        .filter((resolved) => isWithin(resolve(gameRoot, 'party'), resolved))
        .map((resolved) => relative(projectRoot, file) + ' imports ' + relative(projectRoot, resolved))
    );
    expect(reverseDependencies).toEqual([]);
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('keeps the World feature behind its public directory entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const worldImport = mainReferences.find((reference) => reference.specifier === './game/world');
    expect(worldImport).toBeDefined();
    expect(resolveModule(worldImport!.specifier, mainFile)).toBe(featureEntrypoints[5].entry);
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes World Residents through its nested public feature entry point', () => {
    const worldFile = resolve(gameRoot, 'world/index.ts');
    const worldReferences = collectModuleReferences(readFileSync(worldFile, 'utf8'), worldFile);
    const residentsImport = worldReferences.find((reference) => reference.specifier === './residents');

    expect(residentsImport).toBeDefined();
    expect(resolveModule(residentsImport!.specifier, worldFile)).toBe(
      resolve(gameRoot, 'world/residents/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(gameRoot, 'world/residents'),
      entry: resolve(gameRoot, 'world/residents/index.ts')
    });
    expect(worldReferences.map(({ specifier }) => specifier)).not.toContain('./residents/interactions');
    expect(worldReferences.map(({ specifier }) => specifier)).not.toContain('./residents/patrol');
    expect(worldReferences.map(({ specifier }) => specifier)).not.toContain('./residents/gestures');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes house interior transition policy through the public World domain entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const worldImport = mainReferences.find((reference) => reference.specifier === './game/world');

    expect(worldImport).toBeDefined();
    expect(resolveModule(worldImport!.specifier, mainFile)).toBe(resolve(gameRoot, 'world/index.ts'));
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain(
      './game/world/buildings/interior-transition'
    );
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes local game save through its public Persistence feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const persistenceImport = mainReferences.find(
      (reference) => reference.specifier === './app/persistence/local-game-save'
    );

    expect(persistenceImport).toBeDefined();
    expect(resolveModule(persistenceImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'app/persistence/local-game-save/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(sourceRoot, 'app/persistence/local-game-save'),
      entry: resolve(sourceRoot, 'app/persistence/local-game-save/index.ts')
    });
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain(
      './app/persistence/local-game-save/local-game-save'
    );
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes World backdrop and tree runtime consumers through the public entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./game/epic-world');
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./game/tree-asset-runtime');

    const assetManagerTest = resolve(gameRoot, 'asset-manager.test.ts');
    const assetManagerReferences = collectModuleReferences(readFileSync(assetManagerTest, 'utf8'), assetManagerTest);
    expect(assetManagerReferences.some(({ specifier }) => specifier === './world')).toBe(true);
    expect(assetManagerReferences.some(({ specifier }) => specifier === './tree-asset-runtime')).toBe(false);
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('requires production imports to have statically analyzable module specifiers', () => {
    const unresolved = listTypeScriptFiles(sourceRoot)
      .filter((file) => !file.endsWith('.test.ts'))
      .flatMap((file) => collectModuleReferences(readFileSync(file, 'utf8'), file)
        .filter((reference) => reference.specifier === '<non-literal>')
        .map((reference) => relative(projectRoot, file) + ': ' + reference.kind));
    expect(unresolved).toEqual([]);
  });

  it('keeps the production source dependency graph acyclic', () => {
    expect(findDependencyCycles(buildProductionDependencyGraph())).toEqual([]);
  });

  it('routes Save/Load controls through their public UI feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const saveLoadImport = mainReferences.find(
      (reference) => reference.specifier === './ui/save-load-controls'
    );

    expect(saveLoadImport).toBeDefined();
    expect(resolveModule(saveLoadImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'ui/save-load-controls/index.ts')
    );
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain(
      './ui/save-load-controls/save-load-controls'
    );
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes MessageToast runtime through its public UI feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const toastImport = mainReferences.find(
      (reference) => reference.specifier === './ui/message-toast'
    );

    expect(toastImport).toBeDefined();
    expect(resolveModule(toastImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'ui/message-toast/index.ts')
    );
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain(
      './ui/message-toast/message-toast'
    );
  });

  it('routes the MessageToastElement type through its public UI feature entry point', () => {
    const compositionFile = resolve(sourceRoot, 'app/composition/create-game-ui.ts');
    const compositionReferences = collectModuleReferences(
      readFileSync(compositionFile, 'utf8'),
      compositionFile
    );
    const toastImport = compositionReferences.find(
      (reference) => reference.specifier === '../../ui/message-toast'
    );

    expect(toastImport).toBeDefined();
    expect(resolveModule(toastImport!.specifier, compositionFile)).toBe(
      resolve(sourceRoot, 'ui/message-toast/index.ts')
    );
    expect(compositionReferences.map(({ specifier }) => specifier)).not.toContain(
      '../../ui/message-toast/message-toast'
    );
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes browser game controls through the public UI feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainText = readFileSync(mainFile, 'utf8');
    const mainReferences = collectModuleReferences(mainText, mainFile);
    const controlsImport = mainReferences.find((reference) => reference.specifier === './ui/game-controls');

    expect(controlsImport).toBeDefined();
    expect(resolveModule(controlsImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'ui/game-controls/index.ts')
    );
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/game-controls/game-controls');

    const compositionFile = resolve(sourceRoot, 'app/composition/create-game-ui.ts');
    const compositionReferences = collectModuleReferences(readFileSync(compositionFile, 'utf8'), compositionFile);
    const compositionImport = compositionReferences.find(
      (reference) => reference.specifier === '../../ui/game-controls'
    );

    expect(compositionImport).toBeDefined();
    expect(resolveModule(compositionImport!.specifier, compositionFile)).toBe(
      resolve(sourceRoot, 'ui/game-controls/index.ts')
    );
    expect(compositionReferences.map(({ specifier }) => specifier)).not.toContain(
      '../../ui/game-controls/game-controls'
    );

    const implementationFile = resolve(sourceRoot, 'ui/game-controls/game-controls.ts');
    const implementationReferences = collectModuleReferences(
      readFileSync(implementationFile, 'utf8'),
      implementationFile
    );
    const stateImport = implementationReferences.find((reference) => reference.specifier === '../../game/state');
    expect(stateImport).toBeDefined();
    expect(resolveModule(stateImport!.specifier, implementationFile)).toBe(
      resolve(sourceRoot, 'game/state/index.ts')
    );
    expect(mainText).not.toMatch(/window\.addEventListener\(['"]keydown['"]/);
    expect(mainText).not.toMatch(/querySelectorAll<HTMLButtonElement>\(['"]\[data-dir\]['"]\)/);
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes camera zoom UI through its public feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const cameraZoomImport = mainReferences.find((reference) => reference.specifier === './ui/camera-zoom');

    expect(cameraZoomImport).toBeDefined();
    expect(resolveModule(cameraZoomImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'ui/camera-zoom/index.ts')
    );
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/camera-zoom-session');
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/camera-zoom-input');
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/camera-zoom-controls');

    const compositionFile = resolve(sourceRoot, 'app/composition/create-game-ui.ts');
    const compositionReferences = collectModuleReferences(readFileSync(compositionFile, 'utf8'), compositionFile);
    const compositionImport = compositionReferences.find(
      (reference) => reference.specifier === '../../ui/camera-zoom'
    );

    expect(compositionImport).toBeDefined();
    expect(resolveModule(compositionImport!.specifier, compositionFile)).toBe(
      resolve(sourceRoot, 'ui/camera-zoom/index.ts')
    );
    expect(compositionReferences.map(({ specifier }) => specifier)).not.toContain(
      '../../ui/camera-zoom-controls'
    );
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes Opening and Dialogue presentation through the public narrative UI feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainText = readFileSync(mainFile, 'utf8');
    const mainReferences = collectModuleReferences(mainText, mainFile);
    const appCompositionImport = mainReferences.find(
      (reference) => reference.specifier === './app/composition'
    );
    expect(appCompositionImport).toBeDefined();
    expect(resolveModule(appCompositionImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'app/composition/index.ts')
    );

    const compositionFile = resolve(sourceRoot, 'app/composition/create-game-ui.ts');
    const compositionText = readFileSync(compositionFile, 'utf8');
    const compositionReferences = collectModuleReferences(compositionText, compositionFile);
    const narrativeImport = compositionReferences.find(
      (reference) => reference.specifier === '../../ui/narrative'
    );
    expect(narrativeImport).toBeDefined();
    expect(resolveModule(narrativeImport!.specifier, compositionFile)).toBe(
      resolve(sourceRoot, 'ui/narrative/index.ts')
    );
    expect(compositionReferences.map(({ specifier }) => specifier)).not.toContain(
      '../../ui/narrative/narrative-screen-composition'
    );

    expect(mainText).toContain('narrativeScreens.renderOpening(');
    expect(mainText).toContain('narrativeScreens.renderDialogue(');
    expect(mainText).not.toContain('renderOpeningPanel(');
    expect(mainText).not.toContain('renderDialoguePanel(');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('composes character gallery DOM elements outside the main runtime module', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainText = readFileSync(mainFile, 'utf8');
    const mainReferences = collectModuleReferences(mainText, mainFile);
    const compositionImport = mainReferences.find(
      (reference) => reference.specifier === './app/composition'
    );

    expect(compositionImport).toBeDefined();
    expect(resolveModule(compositionImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'app/composition/index.ts')
    );
    expect(mainText).toContain('createCharacterGalleryUiComposition()');

    const galleryStatusStart = mainText.indexOf('function updateGalleryStatus()');
    const galleryCameraStart = mainText.indexOf('function updateGalleryCamera()', galleryStatusStart);
    expect(galleryStatusStart).toBeGreaterThanOrEqual(0);
    expect(galleryCameraStart).toBeGreaterThan(galleryStatusStart);
    const galleryStatus = mainText.slice(galleryStatusStart, galleryCameraStart);
    expect(galleryStatus).toContain('characterGalleryPanelElements');
    expect(galleryStatus).not.toContain('document.querySelectorAll');
    expect(galleryStatus).not.toContain("$('character-gallery-");
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('keeps the canonical Leon fallback model inside the Character feature with unversioned naming', () => {
    const fallbackFile = resolve(gameRoot, 'character/leon-protagonist.ts');
    const fallbackSource = readFileSync(fallbackFile, 'utf8');
    const characterIndex = readFileSync(resolve(gameRoot, 'character/index.ts'), 'utf8');

    expect(characterIndex).toContain("export { createLeonProtagonist } from './leon-protagonist';");
    expect(characterIndex).not.toContain('createPartyModel');
    expect(fallbackSource).not.toMatch(/assetVersion/);
    expect(fallbackSource).not.toMatch(/createLeonV2Protagonist/);
  });

  it('routes HUD presentation through its public UI feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const hudImport = mainReferences.find((reference) => reference.specifier === './ui/hud');

    expect(hudImport).toBeDefined();
    expect(resolveModule(hudImport!.specifier, mainFile)).toBe(resolve(sourceRoot, 'ui/hud/index.ts'));
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/hud-panel');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes Battle UI presentation through its public feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const battleUiImports = mainReferences.filter((reference) => reference.specifier === './ui/battle');

    expect(battleUiImports).toHaveLength(1);
    expect(resolveModule(battleUiImports[0].specifier, mainFile)).toBe(
      resolve(sourceRoot, 'ui/battle/index.ts')
    );
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/battle-action-panel');
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/battle-status-panel');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes character gallery presentation through its public UI feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainText = readFileSync(mainFile, 'utf8');
    const mainReferences = collectModuleReferences(mainText, mainFile);
    const galleryFeatureImport = mainReferences.find((reference) => reference.specifier === './ui/character-gallery');
    expect(galleryFeatureImport).toBeDefined();
    expect(resolveModule(galleryFeatureImport!.specifier, mainFile)).toBe(resolve(sourceRoot, 'ui/character-gallery/index.ts'));
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./game/gallery-camera-framing');
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain('./ui/character-gallery-panel');

    const galleryStatusStart = mainText.indexOf('function updateGalleryStatus()');
    const galleryCameraStart = mainText.indexOf('function updateGalleryCamera()', galleryStatusStart);
    expect(galleryStatusStart).toBeGreaterThanOrEqual(0);
    expect(galleryCameraStart).toBeGreaterThan(galleryStatusStart);
    const galleryStatus = mainText.slice(galleryStatusStart, galleryCameraStart);
    expect(galleryStatus).toContain('renderCharacterGalleryPanel(');
    expect(galleryStatus).not.toContain('.textContent =');
    expect(galleryStatus).not.toContain('.hidden =');
    expect(galleryStatus).not.toContain('.disabled =');
    expect(galleryStatus).not.toContain(".setAttribute('aria-pressed'");
    expect(galleryStatus).not.toContain('.setAttribute("aria-pressed"');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes World Trees through its nested public feature entry point', () => {
    const worldFile = resolve(gameRoot, 'world/index.ts');
    const worldReferences = collectModuleReferences(readFileSync(worldFile, 'utf8'), worldFile);
    const treesImport = worldReferences.find((reference) => reference.specifier === './trees');

    expect(treesImport).toBeDefined();
    expect(resolveModule(treesImport!.specifier, worldFile)).toBe(
      resolve(gameRoot, 'world/trees/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(gameRoot, 'world/trees'),
      entry: resolve(gameRoot, 'world/trees/index.ts')
    });
    expect(worldReferences.map(({ specifier }) => specifier)).not.toContain('./trees/tree-asset-runtime');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('routes World Props through its nested public feature entry point', () => {
    const worldFile = resolve(gameRoot, 'world/index.ts');
    const worldReferences = collectModuleReferences(readFileSync(worldFile, 'utf8'), worldFile);
    const propsImport = worldReferences.find((reference) => reference.specifier === './props');

    expect(propsImport).toBeDefined();
    expect(resolveModule(propsImport!.specifier, worldFile)).toBe(
      resolve(gameRoot, 'world/props/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(gameRoot, 'world/props'),
      entry: resolve(gameRoot, 'world/props/index.ts')
    });
    const worldSpecifiers = worldReferences.map(({ specifier }) => specifier);
    expect(worldSpecifiers).not.toContain('./props/village-props');
    expect(worldSpecifiers).not.toContain('./props/royal-town-props');
    expect(findFeatureDeepImports()).toEqual([]);
  });


  it('routes World Terrain through its nested public feature entry point', () => {
    const worldFile = resolve(gameRoot, 'world/index.ts');
    const worldReferences = collectModuleReferences(readFileSync(worldFile, 'utf8'), worldFile);
    const terrainImport = worldReferences.find((reference) => reference.specifier === './terrain');

    expect(terrainImport).toBeDefined();
    expect(resolveModule(terrainImport!.specifier, worldFile)).toBe(
      resolve(gameRoot, 'world/terrain/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(gameRoot, 'world/terrain'),
      entry: resolve(gameRoot, 'world/terrain/index.ts')
    });
    expect(worldReferences.map(({ specifier }) => specifier)).not.toContain('./terrain/height');
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('uses authored house IDs for interior transitions instead of array positions', () => {
    const mainText = readFileSync(resolve(sourceRoot, 'main.ts'), 'utf8');

    expect(mainText).toContain('type HouseInterior = { id: string;');
    expect(mainText).toMatch(/houseInteriors\.push\(\{\s*id:\s*placement\.id,/);
    expect(mainText).toContain('entryCandidate = { id: interior.id,');
    expect(mainText).toContain('houseInteriors.find((interior) => interior.id === transition.interiorId)');
    expect(mainText).not.toContain('String(index)');
    expect(mainText).not.toContain('Number(transition.interiorId)');
  });

  it('routes World Buildings through its nested public feature entry point', () => {
    const worldFile = resolve(gameRoot, 'world/index.ts');
    const worldReferences = collectModuleReferences(readFileSync(worldFile, 'utf8'), worldFile);
    const buildingsImport = worldReferences.find((reference) => reference.specifier === './buildings');

    expect(buildingsImport).toBeDefined();
    expect(resolveModule(buildingsImport!.specifier, worldFile)).toBe(
      resolve(gameRoot, 'world/buildings/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(gameRoot, 'world/buildings'),
      entry: resolve(gameRoot, 'world/buildings/index.ts')
    });
    expect(worldReferences.map(({ specifier }) => specifier)).not.toContain('./buildings/layout');
    expect(findFeatureDeepImports()).toEqual([]);
  });


  it('routes Dialogue Session through its public application feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const dialogueSessionImport = mainReferences.find(
      (reference) => reference.specifier === './app/narrative/dialogue-session'
    );

    expect(dialogueSessionImport).toBeDefined();
    expect(resolveModule(dialogueSessionImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'app/narrative/dialogue-session/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(sourceRoot, 'app/narrative/dialogue-session'),
      entry: resolve(sourceRoot, 'app/narrative/dialogue-session/index.ts')
    });
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain(
      './app/narrative/dialogue-session/dialogue-session'
    );
    expect(findFeatureDeepImports()).toEqual([]);
  });



  it('routes Chapter Interaction through its public application feature entry point', () => {
    const mainFile = resolve(sourceRoot, 'main.ts');
    const mainReferences = collectModuleReferences(readFileSync(mainFile, 'utf8'), mainFile);
    const chapterInteractionImport = mainReferences.find(
      (reference) => reference.specifier === './app/world/chapter-interaction'
    );

    expect(chapterInteractionImport).toBeDefined();
    expect(resolveModule(chapterInteractionImport!.specifier, mainFile)).toBe(
      resolve(sourceRoot, 'app/world/chapter-interaction/index.ts')
    );
    expect(featureEntrypoints).toContainEqual({
      directory: resolve(sourceRoot, 'app/world/chapter-interaction'),
      entry: resolve(sourceRoot, 'app/world/chapter-interaction/index.ts')
    });
    expect(mainReferences.map(({ specifier }) => specifier)).not.toContain(
      './app/world/chapter-interaction/chapter-interaction'
    );
    expect(findFeatureDeepImports()).toEqual([]);
  });

  it('uses composed HUD elements instead of direct DOM lookups in main', () => {
    const mainSource = readFileSync(resolve(sourceRoot, 'main.ts'), 'utf8');

    expect(mainSource).not.toMatch(/\$\(['"](?:hp|mp|memory|objective|interact)['"]\)/);
  });


});