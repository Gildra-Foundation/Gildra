#!/usr/bin/env node
// Which vendored ValyroUI files may be published. The public registry returns the source of the free (MIT) parts only;
// Pro parts come back without files. Writes valyro-free-files.json, the allow list of export.mjs.
// Run after `npm run valyro:add` / `valyro:update`: node scripts/components-repo/refresh-valyro-licences.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const vendor = path.resolve(here, "../../packages/atlas-ui/src/valyro-ui");
const manifest = JSON.parse(fs.readFileSync(path.join(vendor, "registry-manifest.json"), "utf8"));
const served = new Set();
const seen = new Set();
const list = path.join(here, "valyro-free-files.json");
// Paid items stay on the list after their files leave the kit: the export guard searches for these names.
const proItems = new Set([...manifest.proComponents, ...JSON.parse(fs.readFileSync(list, "utf8")).proItems]);

async function read(name) {
  if (seen.has(name)) return;
  seen.add(name);
  const response = await fetch(`${manifest.registry}/${name}.json`);
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
  const item = await response.json();
  if (item.pro || item.meta?.pro) { proItems.add(name); return; }
  for (const file of item.files ?? []) if (file.content) served.add(String(file.path ?? file.target).replace(/^.*valyro-ui\//, "").replace(/^src\//, ""));
  for (const dependency of item.registryDependencies ?? []) await read(String(dependency).split("/").pop().replace(/\.json$/, ""));
}
for (const name of manifest.components) await read(name);

const installed = manifest.files.map((file) => file.path);
const free = installed.filter((file) => served.has(file)).sort();
fs.writeFileSync(list, `${JSON.stringify({
  licence: "MIT, Copyright (c) 2026 Zulut30 (LICENSE of the npm packages valyro-ui and valyro-cli; https://pro.valyro.xyz/terms/)",
  checkedAt: new Date().toISOString().slice(0, 10),
  proItems: [...proItems].sort(),
  files: free,
}, null, 2)}\n`);
console.log(`${free.length} of ${installed.length} files are free; not published: ${installed.filter((file) => !served.has(file)).join(", ")}`);
