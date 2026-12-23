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
const repo = join(here, "../..");
const site = join(repo, "apps/web/public");
const target = process.argv[2];
if (!target) throw new Error("usage: export.mjs <clone>");
const images = new Set([".webp", ".png", ".svg", ".ico"]);
const { groups } = JSON.parse(readFileSync(join(here, "sources.json"), "utf8"));

for (const name of readdirSync(target)) if (name !== ".git") rmSync(join(target, name), { recursive: true });

/** An .ico holds several pictures; the size of the largest one stands for the file. A byte of 0 means 256. */
function iconSize(data) {
  const sides = Array.from({ length: data.readUInt16LE(4) }, (_, index) => data[6 + index * 16] || 256);
  return { width: Math.max(...sides), height: Math.max(...sides) };
}

const files = [];
for (const group of groups) {
  const skip = new RegExp(group.skip ?? "^$");
  for (const from of group.from) {
    const path = join(group.root ? join(repo, group.root) : site, from);
    const list = statSync(path).isDirectory() ? readdirSync(path).map((name) => join(path, name)).filter((file) => statSync(file).isFile()) : [path];
    for (const file of list) {
      // The smaller copies a page downloads are made from the full picture; only the full one is kept.
      if (!images.has(extname(file)) || skip.test(basename(file)) || (!group.sizes && /-(\d{2,4}|mobile|tablet|portrait)\.\w+$/.test(file))) continue;
      const kind = group.webp ? ".webp" : extname(file);
      const name = `${group.byFolder ? basename(dirname(file)) : basename(file, extname(file)).replace(new RegExp(group.drop ?? "$^"), "")}${kind}`;
      const to = join(target, group.to, name);
      if (files.some((entry) => entry.to === to)) throw new Error(`two files for ${relative(target, to)}`);
      files.push({ file, to, group });
    }
  }
}
/** Copies one picture and measures the copy. */
async function publish(entry) {
  const { file, to, group } = entry;
  mkdirSync(dirname(to), { recursive: true });
  // Large PNG originals go as WebP of the same size; everything else is an exact copy.
  if (group.webp) await sharp(file).webp({ quality: group.webp, alphaQuality: 100 }).toFile(to); else cpSync(file, to);
  const data = readFileSync(to);
  const { width, height } = extname(to) === ".ico" ? iconSize(data) : await sharp(to).metadata();
  Object.assign(entry, { width, height, bytes: data.length, sha256: createHash("sha256").update(data).digest("hex") });
}
const queue = files.values();
await Promise.all(Array.from({ length: 4 }, async () => { for (const entry of queue) await publish(entry); }));
files.sort((a, b) => a.to.localeCompare(b.to, "en"));
writeFileSync(join(target, "manifest.json"), `${JSON.stringify(files.map(({ to, width, height, bytes, sha256 }) => ({ file: relative(target, to), width, height, bytes, sha256 })), null, 1)}\n`);

// How to wear the frames and panels, as the site measured them. Keys are files of this repository.
const kits = join(repo, "apps/web/components/wow/shared/frames");
const kit = (name) => Object.entries(JSON.parse(readFileSync(join(kits, name), "utf8")));
const at = (source) => { const entry = files.find((other) => other.file === join(site, source)); if (!entry) throw new Error(`${source} is measured but not in sources.json`); return relative(target, entry.to); };
const measures = Object.fromEntries([
  ...kit("paintedFrames.json").map(([, { src, window, clip }]) => [at(src), { kind: "picture", window, clip }]),
  ...kit("foreverFrames.json").map(([slug, { w, h, bands }]) => [at(`images/wow/forever/map-frames/${slug}.webp`), { kind: "rail", width: w, height: h, bands }]),
  ...kit("plates.json").map(([, { src, slice, rail, carved = false }]) => [at(src), { kind: "plate", slice, rail, carved }]),
]);
writeFileSync(join(target, "frames.json"), `{\n${Object.entries(measures).map(([file, measure]) => ` ${JSON.stringify(file)}: ${JSON.stringify(measure)}`).join(",\n")}\n}\n`);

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
