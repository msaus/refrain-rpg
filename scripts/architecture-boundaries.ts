import * as ts from 'typescript';

export type ModuleReferenceKind = 'import' | 'export' | 'import-type' | 'dynamic-import' | 'require';

export interface ModuleReference {
  specifier: string;
  kind: ModuleReferenceKind;
}

export function collectModuleReferences(sourceText: string, fileName: string): ModuleReference[] {
  const sourceFile = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);
  const references: ModuleReference[] = [];
  const add = (specifier: ts.Expression | undefined, kind: ModuleReferenceKind): void => {
    if (!specifier) return;
    references.push({
      specifier: ts.isStringLiteralLike(specifier) ? specifier.text : '<non-literal>',
      kind
    });
  };

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) add(node.moduleSpecifier, 'import');
    if (ts.isExportDeclaration(node) && node.moduleSpecifier) add(node.moduleSpecifier, 'export');
    if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      add(node.moduleReference.expression, 'require');
    }
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      add(node.argument.literal, 'import-type');
    }
    if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword && node.arguments[0]) {
        add(node.arguments[0], 'dynamic-import');
      } else if (ts.isIdentifier(node.expression) && node.expression.text === 'require' && node.arguments[0]) {
        add(node.arguments[0], 'require');
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return references;
}

export function findDependencyCycles(graph: ReadonlyMap<string, readonly string[]>): string[][] {
  const visited = new Set<string>();
  const active = new Map<string, number>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  const reported = new Set<string>();

  const visit = (moduleId: string): void => {
    const activeIndex = active.get(moduleId);
    if (activeIndex !== undefined) {
      const cycle = [...stack.slice(activeIndex), moduleId];
      const key = cycle.join('\\0');
      if (!reported.has(key)) {
        reported.add(key);
        cycles.push(cycle);
      }
      return;
    }
    if (visited.has(moduleId)) return;

    active.set(moduleId, stack.length);
    stack.push(moduleId);
    for (const dependency of graph.get(moduleId) ?? []) {
      if (graph.has(dependency)) visit(dependency);
    }
    stack.pop();
    active.delete(moduleId);
    visited.add(moduleId);
  };

  for (const moduleId of graph.keys()) visit(moduleId);
  return cycles;
}
