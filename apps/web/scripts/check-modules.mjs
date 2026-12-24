#!/usr/bin/env node
// Guards the shape of the code: no import cycles, no dead files, no exports nobody imports,
// no file that keeps growing. Known debt is in module-debt.json and only shrinks.
// Run: npm run modules:check (add --update after paying debt off; it refuses to add any).
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "../../..");
const debtFile = path.join(import.meta.dirname, "module-debt.json");
/** Code files longer than this are split. Data files (tables of the game) are not measured. */
const MAX_LINES = 500;
const DATA = /(^|\/)(lib\/data|lib\/wow\/source\w+Names|.*Copy|.*Guides?|.*GuideFirst|.*GuideLast|.*Stages|.*RoutesEn|.*StopsEn|schema\.d)[./]/;

const tracked = execSync("git ls-files --cached --others --exclude-standard apps/web packages scripts", { cwd: root, maxBuffer: 1e8 })
  .toString().trim().split("\n").filter((file) => /\.(ts|tsx|mts|mjs|cjs|js)$/.test(file) && fs.existsSync(path.join(root, file)));
const known = new Set(tracked);
const isSource = (file) => /^(apps\/web\/(app|components|lib)|packages\/[^/]+\/src)\//.test(file) && !file.endsWith(".d.ts");
/** Files the framework, a page of the site or another package opens by name. */
const isEntry = (file) => file.startsWith("apps/web/app/") || file.startsWith("packages/") || file.includes("/_template/") || file === "apps/web/lib/next/memoryCacheHandler.cjs" || !isSource(file);
/** Kept as their authors ship them. */
const isVendored = (file) => file.includes("/valyro-ui/");

const kitPackages = Object.fromEntries(fs.readdirSync(path.join(root, "packages")).map((name) => [`@gildra/${name}`, `packages/${name}/src`]));
function resolve(from, specifier) {
  let base;
  if (specifier.startsWith("@/")) base = `apps/web/${specifier.slice(2)}`;
  else if (specifier.startsWith(".")) base = path.posix.join(path.posix.dirname(from), specifier);
  else {
    const name = specifier.split("/").slice(0, 2).join("/");
    if (!kitPackages[name]) return undefined;
    base = kitPackages[name] + specifier.slice(name.length);
  }
  return ["", ".ts", ".tsx", "/index.ts", "/index.tsx", ".mjs"].map((end) => base + end).find((file) => known.has(file));
}

/** What a file imports (path → names; "*" is everything) and exports. */
function read(file) {
  const text = fs.readFileSync(path.join(root, file), "utf8");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, file.endsWith("x") ? ts.ScriptKind.TSX : undefined);
  const imports = new Map(), exports = new Set(), passed = new Set();
  const link = (specifier, names) => {
    const target = resolve(file, specifier);
    if (target) imports.set(target, new Set([...(imports.get(target) ?? []), ...names]));
  };
  const modifiers = (node) => new Set(node.modifiers?.map((modifier) => modifier.kind));
  const bind = (name) => { if (ts.isIdentifier(name)) exports.add(name.text); else name.elements.forEach((element) => element.name && bind(element.name)); };
  for (const node of source.statements) {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause, named = clause?.namedBindings;
      link(node.moduleSpecifier.text, [
        ...(clause?.name ? ["default"] : []),
        ...(named ? ts.isNamespaceImport(named) ? ["*"] : named.elements.map((element) => (element.propertyName ?? element.name).text) : []),
      ]);
    } else if (ts.isExportDeclaration(node)) {
      const clause = node.exportClause;
      if (node.moduleSpecifier) link(node.moduleSpecifier.text, clause && ts.isNamedExports(clause) ? clause.elements.map((element) => (element.propertyName ?? element.name).text) : ["*"]);
      if (clause && ts.isNamedExports(clause)) clause.elements.forEach((element) => { exports.add(element.name.text); passed.add(element.name.text); });
    } else if (ts.isExportAssignment(node)) exports.add("default");
    else if (modifiers(node).has(ts.SyntaxKind.ExportKeyword)) {
      if (modifiers(node).has(ts.SyntaxKind.DefaultKeyword)) exports.add("default");
      else if (ts.isVariableStatement(node)) node.declarationList.declarations.forEach((declaration) => bind(declaration.name));
      else if (node.name) exports.add(node.name.text);
    }
  }
  // import("…"), import("…").Type and new URL("./worker.ts", import.meta.url)
  for (const match of text.matchAll(/\bimport\(\s*(?:\/\*.*?\*\/\s*)?["']([^"']+)["']|new URL\(\s*["'](\.[^"']+)["']/g)) link(match[1] ?? match[2], ["*"]);
  return { imports, exports, lines: text.split("\n").length };
}

const files = new Map(tracked.map((file) => [file, read(file)]));

/** Groups of files that import each other (Tarjan), types included: a cycle is one module in many files. */
function cycles() {
  const order = new Map(), low = new Map(), stack = [], found = [];
  const visit = (file) => {
    order.set(file, order.size); low.set(file, order.get(file)); stack.push(file);
    for (const next of files.get(file).imports.keys()) {
      if (!isSource(next)) continue;
      if (!order.has(next)) { visit(next); low.set(file, Math.min(low.get(file), low.get(next))); }
      else if (stack.includes(next)) low.set(file, Math.min(low.get(file), order.get(next)));
    }
    if (low.get(file) !== order.get(file)) return;
    const group = stack.splice(stack.indexOf(file));
    if (group.length > 1) found.push(group.sort());
  };
  for (const file of files.keys()) if (isSource(file) && !order.has(file)) visit(file);
  return found;
}

const used = new Map();
for (const { imports } of files.values()) for (const [target, names] of imports) used.set(target, new Set([...(used.get(target) ?? []), ...names]));

const now = { cycles: {}, dead: {}, unused: {}, long: {} };
const groups = cycles();
for (const group of groups) for (const file of group) now.cycles[file] = 1;
for (const [file, { exports, lines }] of files) {
  if (!isSource(file) || isVendored(file)) continue;
  if (lines > MAX_LINES && !DATA.test(file)) now.long[file] = lines;
  if (isEntry(file)) continue;
  const names = used.get(file);
  if (!names) now.dead[file] = 1;
  else if (!names.has("*")) {
    const spare = [...exports].filter((name) => !names.has(name));
    if (spare.length) now.unused[file] = spare.length;
  }
}

const words = {
  cycles: "import each other in a circle: move what both need to a third file",
  dead: "nobody imports it: delete it",
  unused: "exports nobody imports: drop the `export`, then the code itself if nothing uses it",
  long: `longer than ${MAX_LINES} lines: split it by what each part does`,
};
const debt = JSON.parse(fs.readFileSync(debtFile, "utf8"));
const worse = groups.filter((group) => group.some((file) => !debt.cycles?.[file]))
  .map((group) => `${group.map((file) => `${file} → ${[...files.get(file).imports.keys()].filter((next) => group.includes(next)).map((next) => path.basename(next)).join(", ")}`).join("\n  ")}\n    ${words.cycles}`);
for (const kind of ["dead", "unused", "long"]) for (const [file, count] of Object.entries(now[kind])) {
  if (count <= (debt[kind]?.[file] ?? 0)) continue;
  const names = kind === "unused" ? `: ${[...files.get(file).exports].filter((name) => !used.get(file).has(name)).join(", ")}` : kind === "long" ? `: ${count} lines` : "";
  worse.push(`${file}${names}\n    ${words[kind]}`);
}
if (worse.length && !process.argv.includes("--accept")) {
  console.error(`${worse.length} problems\n  ${worse.join("\n  ")}`);
  process.exit(1);
}
if (process.argv.includes("--update") || process.argv.includes("--accept")) {
  const sorted = Object.fromEntries(Object.entries(now).map(([kind, list]) => [kind, Object.fromEntries(Object.entries(list).sort(([a], [b]) => a.localeCompare(b)))]));
  fs.writeFileSync(debtFile, `${JSON.stringify(sorted, null, 2)}\n`);
}
const sum = Object.entries(now).map(([kind, list]) => `${kind} ${Object.keys(list).length}`).join(", ");
console.log(`modules OK: ${files.size} files; known debt: ${sum}`);
