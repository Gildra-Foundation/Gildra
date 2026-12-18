import { readFileSync } from "node:fs";

// Decoded body sizes, in KiB. Small changes must also exceed a noise floor.
// Existing desktop budgets.json uses a different route list and sampling window.
const limits = {
  js: { cap: 1800, floor: 40, growth: 0.1 },
  css: { cap: 700, floor: 20, growth: 0.1 },
  img: { cap: 2500, floor: 100, growth: 0.2 },
};

export function compare(before, after) {
  const keys = Object.keys(after);
  if (!keys.length || (before && Object.keys(before).length !== keys.length)) throw Error("Incomplete comparison");
  const lines = [
    "Decoded KiB · JS/CSS +10% (40/20 KiB minimum), images +20% (100 KiB minimum). Caps 1800/700/2500 KiB. LCP is informational.",
    "",
    "| Viewport / page · Страница | JS | CSS | Images | LCP ms | Over budget · Превышение |",
    "|---|---:|---:|---:|---:|---|",
  ];
  let failed = false;
  for (const key of keys) {
    const previous = before?.[key];
    const current = after[key];
    if (before && !previous) throw Error("Missing baseline for " + key);
    const over = [];
    const cells = [...Object.keys(limits), "lcp"].map(metric => {
      const divisor = metric === "lcp" ? 1 : 1024;
      const value = current[metric] / divisor;
      const old = previous?.[metric] / divisor;
      if (!Number.isFinite(value) || (previous && !Number.isFinite(old))) throw Error("Missing metric " + metric);
      if (metric !== "lcp") {
        const { cap, floor, growth } = limits[metric];
        if (value > cap || (previous && value - old > Math.max(floor, old * growth))) over.push(metric);
      }
      return (previous ? Math.round(old) + " → " : "") + Math.round(value);
    });
    if (over.length) failed = true;
    lines.push("| " + [key, ...cells, over.join(", ") || "—"].join(" | ") + " |");
  }
  return { failed, markdown: lines.join("\n") };
}

if (import.meta.main) {
  const read = file => JSON.parse(readFileSync(file, "utf8"));
  const { BEFORE, AFTER } = process.env;
  const before = /^0{40}$/.test(BEFORE) ? null : read("before.json");
  const result = compare(before, read("after.json"));
  console.log("## Dev · EN/RU · " + (before ? BEFORE + " → " : "") + AFTER + "\n");
  console.log(result.markdown);
  if (result.failed) process.exitCode = 1;
}
