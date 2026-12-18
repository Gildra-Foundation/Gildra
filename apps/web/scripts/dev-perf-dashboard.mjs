// Standalone lab report. No analytics, account IDs or third-party assets.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const read = file => JSON.parse(readFileSync(file, "utf8"));
const ci = process.argv[2] === "--ci";
const labels = ci ? [process.env.BEFORE, process.env.AFTER].map(v => v.slice(0, 10)) : process.argv.slice(3, 5);
const rows = ci ? ["before", "after"].flatMap((phase, index) => {
  const file = phase + ".json";
  if (!index && !existsSync(file)) return [];
  return Object.entries(read(file)).map(([key, {js, css, img, lcp}]) => {
    const [width, path] = key.split(" ");
    return {path, width, phase, group: "CI", js: js/1024, css: css/1024, images: img/1024, lcp};
  });
}) : read(process.argv[2]);

if (!rows.length || labels.length !== 2) throw Error("Expected --ci or samples.json BEFORE AFTER");
for (const row of rows) {
  if (!/^\/[a-z0-9/-]*(?:\?region=us)?$/.test(row.path) || !["before", "after"].includes(row.phase)) throw Error("Expected anonymous route and phase");
}
const json = JSON.stringify({rows,labels}).replaceAll("<", "\\u003c");

const template = readFileSync(new URL("./dev-perf-view.html", import.meta.url), "utf8");
writeFileSync("performance.html", template.replace("/*DATA*/", () => json));
