#!/usr/bin/env node
// Generates the standalone package @gildra/components from packages/atlas-ui: sources, icons, token CSS, README, gallery, CI.
//
//   npm run components:export -- [--out <dir>] [--strict]
//
// The output folder is emptied first (except .git and node_modules), so a run always equals the kit as it is now. Nothing is
// pushed: that is sync.sh. A component that needs a ValyroUI Pro file is left out by itself (valyro-free-files.json is the
// allow list). The guard at the end fails the run when something that must not be published got in.
// --strict also fails when a component has no example in the gallery.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const kit = path.join(repo, "packages/atlas-ui");
const source = path.join(kit, "src");
const template = path.join(here, "template");
const requireWeb = createRequire(path.join(repo, "apps/web/package.json"));
const postcss = createRequire(requireWeb.resolve("next/package.json"))("postcss");
const ts = requireWeb("typescript");

const argv = process.argv.slice(2);
const strict = argv.includes("--strict");
const outAt = argv.indexOf("--out");
const out = path.resolve(process.env.INIT_CWD ?? process.cwd(), outAt === -1 ? path.join(repo, ".artifacts/components-repo") : argv[outAt + 1] ?? "");
if (outAt !== -1 && !argv[outAt + 1]) fail("--out needs a folder");
if (out === repo || repo.startsWith(out + path.sep) || out.startsWith(path.join(repo, "packages")) || out === "/") fail(`refusing to empty ${out}`);
if (fs.existsSync(out) && fs.readdirSync(out).some((name) => name !== ".git") && !isExport(out)) fail(`${out} holds something that is not an earlier export`);

function fail(message) { console.error(`components export: ${message}`); process.exit(1); }
function isExport(directory) {
  try { return JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8")).name === "@gildra/components"; } catch { return false; }
}
const walk = (directory) => fs.readdirSync(directory, { withFileTypes: true })
  .flatMap((entry) => (entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]));
const read = (file) => fs.readFileSync(file, "utf8");
const isStyle = (file) => file.endsWith(".css");
const isCode = (file) => /\.tsx?$/.test(file);

/* ---------- 1. What may go: every kit module whose imports stay inside the free files ---------- */
const valyro = JSON.parse(read(path.join(here, "valyro-free-files.json")));
const free = new Set(valyro.files.map((file) => path.join(source, "valyro-ui", file)));
const vendored = path.join(source, "valyro-ui") + path.sep;

function resolveImport(from, specifier) {
  if (!specifier.startsWith(".")) return null;
  const base = path.resolve(path.dirname(from), specifier);
  const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find((file) => fs.existsSync(file) && fs.statSync(file).isFile());
  if (!found) fail(`${path.relative(repo, from)} imports ${specifier}, which does not exist`);
  return found;
}
function importsOf(file) {
  const found = [];
  if (isStyle(file)) {
    postcss.parse(read(file)).walkAtRules("import", (rule) => {
      const specifier = rule.params.match(/^(?:url\()?['"]([^'"]+)['"]/)?.[1];
      if (specifier) found.push(resolveImport(file, specifier.startsWith(".") ? specifier : `./${specifier}`));
    });
    return found;
  }
  const visit = (node) => {
    let specifier;
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) specifier = node.moduleSpecifier.text;
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(node.arguments[0])) specifier = node.arguments[0].text;
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) specifier = node.argument.literal.text;
    if (specifier) { const target = resolveImport(file, specifier); if (target) found.push(target); }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true));
  return found;
}
function closure(entry) {
  const seen = new Set();
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    queue.push(...importsOf(file));
  }
  return seen;
}

const index = path.join(source, "index.ts");
const own = walk(source).filter((file) => !file.startsWith(vendored) && (isCode(file) || isStyle(file)));
const files = new Set();
const excluded = []; // [module, the paid files it needs]
for (const file of own.filter((file) => isCode(file) && file !== index)) {
  const needed = closure(file);
  const paid = [...needed].filter((dependency) => dependency.startsWith(vendored) && !free.has(dependency));
  if (paid.length) excluded.push([path.relative(source, file), paid.map((dependency) => path.relative(vendored, dependency)).filter(isCode)]);
  else for (const dependency of needed) files.add(dependency);
}
const excludedModules = new Set(excluded.map(([module]) => module.replace(/\.tsx?$/, "")));
// Kit CSS modules that no component imports are shared shapes ("./*.module.css" of the package), unless they belong to an excluded one.
for (const file of own.filter(isStyle)) if (!excludedModules.has(path.relative(source, file).replace(/(\.module)?\.css$/, ""))) files.add(file);
files.add(index);

/* ---------- 2. Copy, with the few changes a standalone package needs ---------- */
fs.mkdirSync(out, { recursive: true });
for (const name of fs.readdirSync(out)) if (name !== ".git" && name !== "node_modules") fs.rmSync(path.join(out, name), { recursive: true });
const put = (file, content) => { const target = path.join(out, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, content); };

/** Replaces exactly what is there; a kit change that removes the anchor stops the export instead of leaking the original. */
const swap = (text, pattern, replacement, what) => (pattern.test(text) ? text.replace(pattern, replacement) : fail(`${what}: the text to replace is gone, update scripts/components-repo/export.mjs`));
const adapt = {
  // Our own coin drawings instead of the game's pictures.
  "AtlasMoney.tsx": (text) => swap(swap(text, /coins = "[^"]*"/, 'coins = "/coins"', "AtlasMoney coins"), /\.png\b/g, ".svg", "AtlasMoney coin files"),
  // The breadcrumb JSON-LD must name the reader's site, not ours.
  "breadcrumbJsonLd.ts": (text) => swap(text, /export const SITE_ORIGIN = "[^"]*";/, 'export const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_URL ?? "https://example.com";', "breadcrumb origin"),
  "index.ts": (text) => text.split("\n").filter((line) => ![...excludedModules].some((module) => line.includes(`"./${module}"`))).join("\n"),
};
const rename = (text) => text
  .replaceAll("@gildra/atlas-ui", "@gildra/components")
  .replaceAll("packages/atlas-ui/README.md", "README.md")
  .replace(/(?:apps\/web\/)?app\/styles\/atlas-theme\.css/g, "src/tokens.css")
  .replace(/ \(roadmap item \d+\)/g, "")
  .replace(/\(components\/atlas\)/g, "(its own AtlasFrame)")
  .replace(/, apps\/web\/scripts\/[\w-]+\.mjs/g, "");
for (const file of files) {
  const name = path.relative(source, file);
  const text = read(file);
  // Vendored files stay byte for byte: their licence and origin are easier to follow.
  put(path.join("src", name), file.startsWith(vendored) ? text : rename(adapt[name] ? adapt[name](text) : text));
}

/* ---------- 3. Tokens: the theme without the parts only the site uses ---------- */
const siteOnly = /^--(?!atlas-)|^--atlas-(dungeon|ruby|font-dungeon|font-brand|font-title|seal|rune|filigree|grain|ember|accent-2|duration-(sweep|draw)|ease-ambient)/;
const theme = postcss.parse(read(path.join(repo, "apps/web/app/styles/atlas-theme.css")));
const styleText = [...files].map(read).join("\n");
for (let removed = 1; removed;) {
  removed = 0;
  const used = new Set(`${styleText}\n${theme.toString()}`.match(/var\(\s*--[\w-]+/g)?.map((match) => match.replace(/var\(\s*/, "")));
  theme.walkDecls(siteOnly, (declaration) => { if (!used.has(declaration.prop)) { declaration.remove(); removed++; } });
}
theme.walkComments((comment) => comment.remove());
theme.walkRules((rule) => { if (!rule.nodes.length) rule.remove(); });
theme.walkAtRules((rule) => { if (rule.nodes && !rule.nodes.length) rule.remove(); });
put("src/tokens.css", `/* Design tokens of @gildra/components. Generated from the site's theme: change the look by overriding a token on :root.
   Fonts: define --font-atlas-display and --font-ui (next/font variables or plain family names); system fonts stand in otherwise. */
${theme.toString().replace(/\n{2,}/g, "\n").trim()}\n`);

/* ---------- 4. Package files, README, gallery ---------- */
for (const file of walk(template)) {
  const name = path.relative(template, file);
  if (name.split(path.sep).includes("node_modules") || name === "README.md") continue;
  put(name === "gitignore" ? ".gitignore" : name, fs.readFileSync(file));
}
fs.copyFileSync(path.join(repo, "LICENSE"), path.join(out, "LICENSE"));

const guide = read(path.join(kit, "README.md")).match(/<!-- export:start -->\n([\s\S]*?)<!-- export:end -->/)?.[1] ?? fail("packages/atlas-ui/README.md lost its export:start / export:end marks");
const forReaders = guide
  .replaceAll("@gildra/atlas-ui", "@gildra/components")
  .replaceAll('from "@/components/atlas"', 'from "@gildra/components"')
  .replace(/\bAtlasFrame\b/g, "AtlasFrameShell")
  .replace("| `AtlasFrameShell` (`AtlasFrameShell` in the app) |", "| `AtlasFrameShell` |")
  .replace(' scene="dungeons"', "");
put("README.md", read(path.join(template, "README.md")).replace("<!-- guide -->", () => forReaders.trim()));

put("THIRD_PARTY.md", `# Third-party parts

\`src/valyro-ui/\` holds components of [ValyroUI](https://valyro.xyz), free core, under the MIT License. Three style files are scoped to
this package's theme; the rest is unchanged. Nothing of ValyroUI Pro is included.

\`\`\`
MIT License

Copyright (c) 2026 Zulut30

${read(path.join(repo, "LICENSE")).split("\n").slice(4).join("\n").trim()}
\`\`\`

The gallery uses the fonts Inter and Alegreya (SIL Open Font License 1.1) from npm; they are not part of the package.

World of Warcraft is a trademark of Blizzard Entertainment, Inc. This project is not affiliated with Blizzard. It contains no game
art: icons and coins are our own drawings.
`);

/* ---------- 5. Guard ---------- */
const problems = [];
const allowedPictures = new Set(["gallery/public/coins/gold.svg", "gallery/public/coins/silver.svg", "gallery/public/coins/copper.svg"]);
const pascal = (name) => name.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join("");
const paidNames = valyro.proItems.flatMap((item) => [pascal(item), `ui-${item}`]);
const paidWords = new RegExp(`(?<![\\w-])(${[...paidNames, ...excludedModules].join("|")})(?![A-Za-z])`);
const forbidden = [
  ["a paid or excluded component", paidWords],
  ["an absolute home path", /\/(?:home|Users|root)\/[\w.-]+|~\/(?!\/)[\w.-]+/],
  ["an e-mail address", /[\w.+-]+@(?!\d)[\w-]+\.(?:[\w-]+\.)*[a-z]{2,}(?![\w/])/i],
  ["a secret", /\bgh[pousr]_\w{20,}|github_pat_\w+|\bsk-[\w-]{20,}|\bAKIA[0-9A-Z]{16}|\bxox[abprs]-|\beyJ[\w-]{10,}\.[\w-]{10,}\.|-----BEGIN [A-Z ]*PRIVATE KEY|\bnpm_\w{30,}|\bglpat-/],
  ["an internal address", /\b(?:(?:10|127)(?:\.\d{1,3}){3}|(?:192\.168|172\.(?:1[6-9]|2\d|3[01]))(?:\.\d{1,3}){2})\b|\b[\w-]+\.(?:internal|local|lan)\b(?!\()|gildra\.net|staging\./i],
  ["a path to game art", /\/assets\/(?:wow|specs|classes|abilities)\b|zamimg|render\.worldofwarcraft|wow-ui-textures/i],
];
const all = walk(out).map((file) => path.relative(out, file)).filter((file) => !/^(\.git|node_modules)\//.test(file));
for (const file of all) {
  if (/\.(png|jpe?g|webp|avif|gif|ico|blp|tga|dds|bmp|glb|m2|mp[34]|webm|woff2?|ttf|otf)$/i.test(file) || (file.endsWith(".svg") && !allowedPictures.has(file))) { problems.push(`${file}: a picture, font or media file`); continue; }
  if (file.startsWith("src/valyro-ui/") && !free.has(path.join(source, file.slice(4)))) problems.push(`${file}: not on the list of free ValyroUI files`);
  const text = read(path.join(out, file));
  if (/;base64,[A-Za-z0-9+/]{200,}/.test(text)) problems.push(`${file}: an embedded binary`);
  text.split("\n").forEach((line, at) => {
    for (const [what, pattern] of forbidden) { const hit = line.match(pattern); if (hit) problems.push(`${file}:${at + 1}: ${what} (${what === "a secret" ? `${hit[0].slice(0, 6)}…` : hit[0].slice(0, 60)})`); }
  });
}
for (const [name, target] of Object.entries(JSON.parse(read(path.join(out, "package.json"))).exports)) {
  if (!target.includes("*") && !fs.existsSync(path.join(out, target))) problems.push(`package.json: "${name}" leads to ${target}, which is not in the export`);
}
if (problems.length) { console.error(problems.join("\n")); fail(`${problems.length} things must not be published; ${out} is not usable`); }

/* ---------- 6. Report ---------- */
const gallery = all.filter((file) => file.startsWith("gallery/") && isCode(file)).map((file) => read(path.join(out, file))).join("\n");
const exported = [...files].filter((file) => file.endsWith(".tsx") && path.dirname(file) === source)
  .flatMap((file) => [...read(file).matchAll(/^export (?:function|const) (Atlas[A-Z]\w+)/gm)].map((match) => match[1]));
const inner = new Set(["AtlasAnchorSpy", "AtlasArrival", "AtlasChoiceHighlight", "AtlasCountUp", "AtlasMorphPreload", "AtlasStatsCard", "AtlasStatsCardLite", "AtlasStatsCountUp", "AtlasArtGlow", "AtlasFrameArt"]);
const unseen = exported.filter((name) => !inner.has(name) && !new RegExp(`<${name}\\b`).test(gallery));
console.log(`${all.length} files in ${out}`);
for (const [module, paid] of excluded) console.log(`left out: ${module} (needs ${paid.join(", ")})`);
const vendorLeft = walk(path.join(source, "valyro-ui")).filter((file) => (isCode(file) || isStyle(file)) && !files.has(file));
console.log(`left out: ${vendorLeft.length} vendored files, paid or unused`);
if (unseen.length) { console.log(`no example in the gallery: ${unseen.join(", ")}`); if (strict) process.exit(1); }
