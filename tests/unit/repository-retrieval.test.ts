import { readFileSync, readdirSync } from "node:fs";
import { posix } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";
import { retrievePlanContext } from "@/lib/plan-context-retrieval";

// Independent stress test. Never pass source code, import specifiers or labels to the ranker.
function walk(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const path = posix.join(folder, entry.name);
    if (entry.isDirectory()) return walk(path);
    return entry.isFile() && /\.tsx?$/.test(path) && !path.endsWith(".d.ts") ? [path] : [];
  });
}

function imports(path: string, paths: Set<string>) {
  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
  const dependencies = new Set<string>();
  for (const node of source.statements) {
    if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier)) continue;
    const name = node.moduleSpecifier.text;
    if (!name.startsWith("@/") && !name.startsWith(".")) continue;
    const base = name.startsWith("@/") ? name.slice(2) : posix.join(posix.dirname(path), name);
    const resolved = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]
      .map(suffix => base + suffix).find(candidate => paths.has(candidate));
    if (resolved && resolved !== path) dependencies.add(resolved);
  }
  return dependencies;
}

it("reports filename-only retrieval against actual internal TypeScript imports", () => {
  const paths = ["app", "components", "lib", "store"].flatMap(walk).sort();
  const files = paths.map(path => ({ path, description: "" }));
  const all = new Set(paths);
  const totals = { files: files.length, targets: 0, dependencies: 0, hits: 0, firstThreeHits: 0, expectedRandomHits: 0, abstained: 0 };
  for (const target of files) {
    const expected = imports(target.path, all);
    if (!expected.size) continue;
    totals.targets++;
    totals.dependencies += expected.size;
    // Exact expected hit count under uniform sampling of three distinct files.
    const n = files.length - 1;
    totals.expectedRandomHits += 1 - [0, 1, 2].reduce((p, i) =>
      p * (n - expected.size - i) / (n - i), 1);
    const matches = retrievePlanContext(target, files);
    const baseline = files.filter(file => file.path !== target.path).slice(0, 3);
    expect(matches).toEqual(retrievePlanContext(target, [...files].reverse()));
    expect(matches.length).toBeLessThanOrEqual(3);
    expect(matches).not.toContain(target);
    if (!matches.length) totals.abstained++;
    if (matches.some(file => expected.has(file.path))) totals.hits++;
    if (baseline.some(file => expected.has(file.path))) totals.firstThreeHits++;
  }
  expect(totals.targets).toBeGreaterThan(0);
  console.log("REPOSITORY_RETRIEVAL", JSON.stringify(totals));
});
