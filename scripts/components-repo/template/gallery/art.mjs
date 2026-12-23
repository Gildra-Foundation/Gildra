// Brings the artwork of github.com/Gildra-Foundation/asset into gallery/public/art and makes small copies for the pages.
// ASSET_DIR=<folder> takes a local copy instead of the repository.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const art = join(root, "gallery/public/art");
const thumbs = join(root, "gallery/public/thumbs");
const clone = join(root, "node_modules/.cache/asset");
const git = (...options) => execFileSync("git", options, { stdio: "inherit" });

let source = process.env.ASSET_DIR;
if (!source) {
  source = clone;
  if (existsSync(join(clone, ".git"))) { git("-C", clone, "fetch", "--quiet", "--depth", "1", "origin", "main"); git("-C", clone, "reset", "--quiet", "--hard", "origin/main"); }
  else git("clone", "--quiet", "--depth", "1", "https://github.com/Gildra-Foundation/asset.git", clone);
}
const manifest = readFileSync(join(source, "manifest.json"), "utf8");
const current = existsSync(join(art, "manifest.json")) && readFileSync(join(art, "manifest.json"), "utf8") === manifest && existsSync(thumbs);
if (!current) {
  for (const folder of [art, thumbs]) rmSync(folder, { recursive: true, force: true });
  cpSync(source, art, { recursive: true, filter: (file) => !file.includes(`${source}/.git`) });
  const queue = JSON.parse(manifest).filter(({ file }) => !/\.(svg|ico)$/.test(file)).values();
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (const { file } of queue) {
      const to = join(thumbs, `${file.slice(0, -extname(file).length)}.webp`);
      mkdirSync(dirname(to), { recursive: true });
      await sharp(join(source, file)).resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toFile(to);
    }
  }));
}
console.log(`art: ${JSON.parse(manifest).length} files${current ? ", unchanged" : ""}`);
