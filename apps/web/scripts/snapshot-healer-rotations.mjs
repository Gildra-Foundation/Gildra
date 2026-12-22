#!/usr/bin/env node
/**
 * Writes apps/web/data/wow/rotation/healers.json: the healers' rotations as the live site last read them from combat
 * logs. A visitor gets this file at once, and so does a server without the Warcraft Logs credentials.
 *
 *   node apps/web/scripts/snapshot-healer-rotations.mjs [origin]
 *
 * Only the live site has the credentials, so the script asks it. A specialization that has not been read there since
 * the committed answer keeps that answer.
 */
import fs from "node:fs";
import path from "node:path";

const web = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const file = path.join(web, "data/wow/rotation/healers.json");
const response = await fetch(`${process.argv[2] ?? "https://wowarcana.com"}/api/wow/rotation/healers`, { signal: AbortSignal.timeout(20_000) });
if (!response.ok) throw new Error(`the site answered ${response.status}`);
const live = await response.json(), next = JSON.parse(fs.readFileSync(file, "utf8"));
const round = (value) => (typeof value === "number" ? Math.round(value * 1e4) / 1e4 : Array.isArray(value) ? value.map(round) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, round(entry)])) : value);
for (const [slug, entry] of Object.entries(live)) {
  const modes = Object.values(entry.logs);
  if (!modes.length || modes.some((mode) => !mode.casts.length || !mode.healing.length)) { console.log(`${slug}: incomplete, skipped`); continue; }
  if (next[slug] && next[slug].readAt >= entry.readAt) continue;
  next[slug] = round(entry);
  console.log(`${slug}: ${entry.readAt}, ${Object.keys(entry.logs).join(" + ")}`);
}
fs.writeFileSync(file, `${JSON.stringify(Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b))), null, 1)}\n`);
console.log(`${Object.keys(next).length} of 7 healers in the file`);
