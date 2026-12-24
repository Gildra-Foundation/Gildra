#!/usr/bin/env node
// Writes the standalone repository of Farsight into a folder: packages/farsight as it is committed, the package files of
// template/, the licence. The folder is emptied first (except .git and node_modules). Pushed by sync.sh.
//   node scripts/farsight-repo/export.mjs <folder>
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const here = import.meta.dirname, repo = path.resolve(here, "../.."), engine = path.join(repo, "packages/farsight"), template = path.join(here, "template");
const fail = (message) => { console.error(`farsight export: ${message}`); process.exit(1); };
if (!process.argv[2]) fail("name the folder to write to");
const out = path.resolve(process.argv[2]);
const earlier = () => { try { return JSON.parse(fs.readFileSync(path.join(out, "package.json"), "utf8")).name === "@gildra/farsight"; } catch { return false; } };
if (out === repo || repo.startsWith(out + path.sep) || out.startsWith(path.join(repo, "packages"))) fail(`refusing to empty ${out}`);
if (fs.existsSync(out) && fs.readdirSync(out).some((name) => name !== ".git") && !earlier()) fail(`${out} holds something that is not an earlier export`);

fs.mkdirSync(out, { recursive: true });
for (const name of fs.readdirSync(out)) if (name !== ".git" && name !== "node_modules") fs.rmSync(path.join(out, name), { recursive: true });

/** The files git knows: the demo's painted world and other leftovers of a working copy stay here. */
const tracked = (folder) => execFileSync("git", ["-C", folder, "ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const files = [];
const copy = (from, name, to = name) => {
  fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true });
  fs.copyFileSync(path.join(from, name), path.join(out, to));
  files.push(to);
};
for (const name of tracked(engine)) if (name !== "package.json" && name !== ".gitignore") copy(engine, name);
for (const name of tracked(template)) copy(template, name, name === "gitignore" ? ".gitignore" : name);
copy(repo, "LICENSE");

/** The repository is public: the engine, its invented demo world and nothing else. */
const forbidden = [
  ["the site's code", /["']@\/|@gildra\/(?!farsight)/],
  ["a path of this machine", /\/(?:home|Users|root)\/[\w.-]+/],
  ["an e-mail address", /[\w.+-]+@(?!\d)[\w-]+\.(?:[\w-]+\.)*[a-z]{2,}(?![\w/])/i],
  ["a secret", /\bgh[pousr]_\w{20,}|github_pat_\w+|\bsk-[\w-]{20,}|\bAKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|\bnpm_\w{30,}/],
  ["a name of the game", /warcraft|blizzard|azeroth|silvermoon|midnight|khaz|azsuna|suramar|boralus|kul tiras|stormwind|orgrimmar|kalimdor|northrend|pandaria|quel'?thalas|outland|draenor|dalaran/i],
];
const problems = [];
for (const name of files) {
  if (/\.(png|jpe?g|webp|avif|gif|svg|blp|mp4|webm|woff2?)$/i.test(name)) { if (!name.startsWith("docs/")) problems.push(`${name}: a picture outside docs/`); continue; }
  fs.readFileSync(path.join(out, name), "utf8").split("\n").forEach((line, at) => {
    for (const [what, pattern] of forbidden) if (pattern.test(line)) problems.push(`${name}:${at + 1}: ${what}`);
  });
}
if (problems.length) { console.error(problems.join("\n")); fail(`${problems.length} things must not be published`); }
console.log(`${files.length} files in ${out}`);
