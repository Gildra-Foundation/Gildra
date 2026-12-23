#!/usr/bin/env node
// Guards the atlas theme: stylesheets that opted in must take colours, fonts,
// type sizes and motion times from the tokens in app/styles/atlas-theme.css.
//
// Checked files: every CSS module (*.module.css) in components/, app/ and packages/, plus
// any stylesheet whose first line contains `atlas:strict`, except the surfaces
// listed in `exempt` with their reason. New modules are strict by default.
// Run: npm run atlas:check
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const scanDirs = ["components", "app", "../../packages"];
const exempt = {
  "components/platform/home/": "shared parts of the hidden fixture pages",
  "components/wow/audit/": "character tools — being moved onto tokens",
  "components/platform/rotation/": "rotation lab — per-spec themed workbench (to tokens in roadmap wave 3)",
  "components/platform/profile/": "fixture page — hidden for the WoW MVP",
  "components/platform/patches/": "fixture page — hidden for the WoW MVP",
  "components/league/": "League of Legends — hidden for the WoW MVP",
  "components/platform/games/": "Genshin and Diablo hubs — hidden for the WoW MVP",
  "components/platform/compare/": "fixture page — hidden for the WoW MVP",
  "components/analytics/": "analytics product skin",
  "components/motion/routeTransition.module.css": "global route chrome, rendered outside the atlas scope",
  "components/platform/shared/platformAtmosphere.module.css": "atmosphere of the hidden fixture pages",
  "components/wow/season2/": "Season 2 status hub skin — to tokens in roadmap wave 3",
  "components/talents/TalentTreePanel.module.css": "talent tree — class colours of the game",
};
const allowedWeights = new Set(["400", "500", "600", "700"]);
const allowedHex = new Set(["#000", "#020303"]);
// Motion: UI tempo comes from the --atlas-duration-* tokens (app/styles/atlas-theme.css).
// Literal times of 2 s and more are scene loops (mist, sway) with their own slow tempo;
// scroll-driven animations have no time. Below, motion owned by another surface.
const motionExempt = {};
// Literal times that were already in these files on 21 Dec 2026. The counts only go
// down: a new one fails the check. Lower or delete a line when you clean its file.
const motionDebt = {};
const choreographed = [];
const stripFunctions = (value) => { let previous; do { previous = value; value = value.replace(/(?:var|cubic-bezier|linear|steps|calc)\([^()]*\)/g, ""); } while (value !== previous); return value; };
const retiredAliases = {
  background: "--atlas-bg", title: "--atlas-text-strong", muted: "--atlas-text-muted", "accent-bright": "--atlas-accent-strong",
  border: "--atlas-line", rule: "--atlas-line-soft", display: "--atlas-font-display", ui: "--atlas-font-ui",
};
const retiredAlias = new RegExp(`--atlas-(${Object.keys(retiredAliases).join("|")})(?![\\w-])`, "g");

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".next")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.name.endsWith(".css")) yield full;
  }
}

const problems = [];
const motion = {};
let checked = 0;
for (const dir of scanDirs) {
  for (const file of walk(path.join(root, dir))) {
    const rel = path.relative(root, file);
    const source = fs.readFileSync(file, "utf8");
    // Removed aliases must not come back in any stylesheet.
    source.split("\n").forEach((line, index) => {
      for (const match of line.matchAll(retiredAlias)) problems.push(`${rel}:${index + 1}  ${match[0]} was retired — use ${retiredAliases[match[1]]}`);
    });
    const marked = source.split("\n", 1)[0].includes("atlas:strict");
    const strict = marked || (rel.endsWith(".module.css") && !Object.keys(exempt).some((prefix) => rel.startsWith(prefix)));
    if (!strict) continue;
    checked += 1;
    // Headings of a page, a section or a block speak in the display face; names inside lists stay in the UI face (15 px and less).
    for (const match of source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " ")).matchAll(/([^{};]*)\{([^{}]*)\}/g)) {
      if (!/(?:^|[\s>+~])h[1-4]\s*(?:,|$)/.test(match[1].trim()) || !/--atlas-text-(?:hero|h2|h3|title)\b/.test(match[2])) continue;
      const line = source.slice(0, match.index + match[1].length).split("\n").length;
      if (/\bfont\s*:/.test(match[2]) && !match[2].includes("--atlas-font-display")) problems.push(`${rel}:${line}  heading in the UI face — use var(--atlas-font-display)`);
    }
    source.split("\n").forEach((line, index) => {
      const code = line.replace(/\/\*.*?\*\//g, "");
      const where = `${rel}:${index + 1}`;
      for (const match of code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
        if (!allowedHex.has(match[0].toLowerCase())) problems.push(`${where}  colour ${match[0]} — use a --atlas-* colour token`);
      }
      for (const match of code.matchAll(/(?:font-weight|font)\s*:\s*([1-9]\d{2})\b/g)) {
        if (!allowedWeights.has(match[1]) && !rel.startsWith("components/classic/")) problems.push(`${where}  font weight ${match[1]} — use 400, 500, 600 or 700`);
      }
      const family = code.match(/font-family\s*:\s*([^;]+)/);
      if (family && !family[1].includes("var(--atlas-font")) problems.push(`${where}  font-family "${family[1].trim()}" — use var(--atlas-font-display) or var(--atlas-font-ui)`);
      const shorthand = code.match(/(?:^|[\s;{])font\s*:\s*([^;]+)/);
      if (shorthand && !shorthand[1].includes("var(--atlas-font") && !/^(inherit|initial|unset)$/.test(shorthand[1].trim())) problems.push(`${where}  font shorthand without an atlas font token`);
      if (!/animation-timeline/.test(code) && !Object.keys(motionExempt).some((prefix) => rel.startsWith(prefix))) {
        for (const [declaration, kind, , value] of code.matchAll(/(transition|animation)(-duration|-delay)?\s*:\s*([^;}]*)/g)) {
          if (choreographed.some((pattern) => pattern.test(declaration))) continue;
          const times = [...stripFunctions(value).matchAll(/(?:^|[\s,])-?(\d*\.?\d+)(ms|s)\b/g)].map(([, number, unit]) => Number(number) * (unit === "s" ? 1000 : 1)).filter((time) => time > 1);
          const literal = times.filter((time) => kind === "transition" || time < 2000);
          if (literal.length) (motion[rel] ??= []).push(`${where}  ${kind} time ${literal.map((time) => `${time}ms`).join(", ")} — use a --atlas-duration-* token`);
        }
      }
      for (const match of code.matchAll(/font-size\s*:\s*(\d+(?:\.\d+)?)px/g)) {
        if (Number(match[1]) < 11) problems.push(`${where}  font-size ${match[1]}px is below the 11 px minimum — use --atlas-text-label or larger`);
      }
    });
  }
}

for (const [file, found] of Object.entries(motion)) if (found.length > (motionDebt[file] ?? 0)) problems.push(...found);

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\natlas:check — ${problems.length} problem(s) in ${checked} strict stylesheet(s).`);
  process.exit(1);
}
console.log(`atlas:check — ${checked} strict stylesheet(s) use theme tokens only.`);
