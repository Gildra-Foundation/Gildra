import { readFileSync } from "node:fs";

const quantile = (samples, q) => [...samples].sort((a, b) => a - b)[Math.ceil(samples.length * q) - 1];

export function compareTimings(before, after) {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after)]);
  if (!keys.size) throw Error("No measurements");
  const lines = [
    "### Sequential timings · ms",
    "Five visits after warmup. Flag a median increase over 15% and 50 ms (INP 32 ms) only when the middle halves do not overlap.",
    "",
    "| View / metric | Before | After | Status |",
    "|---|---:|---:|---|",
  ];
  let failed = false;
  for (const key of keys) {
    const a = before?.[key] ?? [];
    const b = after[key] ?? [];
    const inp = key.endsWith(" inp");
    const format = values => values.length ? Math.round(quantile(values, .5)) + " (n=" + values.length + ")" : "—";
    if (![...a, ...b].every(v => Number.isFinite(v) && v > 0)) throw Error("Invalid duration " + key);
    if (!inp && (b.length !== 5 || (before && a.length !== 5))) throw Error("Incomplete comparison " + key);
    // Short events sometimes do not reach the browser's Event Timing threshold.
    const enough = a.length >= 3 && b.length >= 3;
    const old = quantile(a, .5);
    const regression = enough && quantile(b, .5) - old > Math.max(old * .15, inp ? 32 : 50)
      && quantile(b, .25) > quantile(a, .75);
    if (regression) failed = true;
    lines.push("| " + [key, format(a), format(b), !enough ? "insufficient data" : regression ? "regression" : "ok"].join(" | ") + " |");
  }
  return { failed, markdown: lines.join("\n") };
}

if (import.meta.main) {
  const read = phase => JSON.parse(readFileSync(phase + "-timings.json", "utf8"));
  const result = compareTimings(/^0{40}$/.test(process.env.BEFORE) ? null : read("before"), read("after"));
  console.log(result.markdown);
  if (result.failed) process.exitCode = 1;
}
