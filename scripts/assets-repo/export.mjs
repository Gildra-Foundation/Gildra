// Copies the site's own artwork into a clone of github.com/Gildra-Foundation/asset:
//   node scripts/assets-repo/export.mjs <clone>
// Only what sources.json lists is copied. That list holds artwork made for this site; pictures of the
// game, of guide sites and of addons never go there. Everything the clone holds is rebuilt from the list.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, "../../apps/web/public");
const target = process.argv[2];
if (!target) throw new Error("usage: export.mjs <clone>");
const images = new Set([".webp", ".png", ".svg"]);
const { groups } = JSON.parse(readFileSync(join(here, "sources.json"), "utf8"));

for (const name of readdirSync(target)) if (name !== ".git") rmSync(join(target, name), { recursive: true });

const files = [];
for (const group of groups) {
  const skip = new RegExp(group.skip ?? "^$");
  for (const from of group.from) {
    const path = join(site, from);
    const list = statSync(path).isDirectory() ? readdirSync(path).map((name) => join(path, name)).filter((file) => statSync(file).isFile()) : [path];
    for (const file of list) {
      // The smaller copies a page downloads are made from the full picture; only the full one is kept.
      if (!images.has(extname(file)) || skip.test(basename(file)) || /-(\d{2,4}|mobile|tablet|portrait)\.\w+$/.test(file)) continue;
      const name = group.byFolder ? `${basename(dirname(file))}${extname(file)}` : basename(file);
      const to = join(target, group.to, name);
      if (files.some((entry) => entry.to === to)) throw new Error(`two files for ${relative(target, to)}`);
      mkdirSync(dirname(to), { recursive: true });
      cpSync(file, to);
      const { width, height } = await sharp(file).metadata();
      const data = readFileSync(file);
      files.push({ to, group, width, height, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") });
    }
  }
}
files.sort((a, b) => a.to.localeCompare(b.to, "en"));
writeFileSync(join(target, "manifest.json"), `${JSON.stringify(files.map(({ to, width, height, bytes, sha256 }) => ({ file: relative(target, to), width, height, bytes, sha256 })), null, 1)}\n`);

// One sheet of the frames for the front page.
const frames = files.filter((file) => file.group.preview);
const [w, h, columns] = [300, 210, 5];
const rows = Math.ceil(frames.length / columns);
const cells = await Promise.all(frames.map(async (file, index) => ({
  input: await sharp(file.to).resize(w - 20, h - 20, { fit: "contain", background: "#00000000" }).png().toBuffer(),
  left: (index % columns) * w + 10, top: Math.floor(index / columns) * h + 10,
})));
await sharp({ create: { width: columns * w, height: rows * h, channels: 3, background: "#0b0f16" } }).composite(cells).webp({ quality: 82 }).toFile(join(target, "preview.webp"));

const folders = [...new Set(groups.map((group) => group.to))].map((folder) => {
  const group = groups.find((entry) => entry.to === folder);
  return `| [\`${folder}\`](${folder}) | ${files.filter((file) => dirname(relative(target, file.to)) === folder).length} | ${group.about} |`;
});
writeFileSync(join(target, "README.md"), readFileSync(join(here, "README.template.md"), "utf8").replace("<!-- folders -->", folders.join("\n")));
console.log(`${files.length} files, ${(files.reduce((sum, file) => sum + file.bytes, 0) / 1e6).toFixed(1)} MB`);
