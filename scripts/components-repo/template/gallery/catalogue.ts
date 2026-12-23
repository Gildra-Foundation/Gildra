import type { ComponentType } from "react";
import guide from "../README.md?raw";

/** The catalogue is the component table of README.md plus one example per row in ./demos. */
export type Entry = { slug: string; title: string; names: string[]; use: string; group: string; Demo: ComponentType; code: string; wide: boolean };

const demos = import.meta.glob<{ default: ComponentType; wide?: boolean }>("./demos/*.tsx", { eager: true });
const sources = import.meta.glob<string>("./demos/*.tsx", { eager: true, query: "?raw", import: "default" });

const kebab = (name: string) => name.replace(/^Atlas/, "").replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
const readable = (code: string) => code.replace(/^export const wide.*\n\n?/m, "").replaceAll('"../../src"', '"@gildra/components"').replaceAll('"../../src/', '"@gildra/components/').trim();

const entries: Entry[] = [];
let group = "";
for (const line of guide.slice(guide.indexOf("\n## Components")).split("\n")) {
  const heading = line.match(/^#{2,3} (.+)/);
  if (heading) group = heading[1];
  const cells = line.startsWith("| `") ? line.replace(/\s*\|\s*$/, "").split(" | ") : [];
  const names = (cells[0] ?? "").match(/\b(?:Atlas[A-Z]\w+|notify)\b/g) ?? [];
  const [title = ""] = names;
  const demo = demos[`./demos/${title}.tsx`];
  if (!demo) continue;
  entries.push({ slug: kebab(title), title, names: [...new Set(names)], use: cells[1] ?? "", group, Demo: demo.default, wide: Boolean(demo.wide), code: readable(sources[`./demos/${title}.tsx`]) });
}
const unknown = Object.keys(demos).filter((file) => !entries.some((entry) => file === `./demos/${entry.title}.tsx`));
if (unknown.length) throw new Error(`No row in README.md for ${unknown.join(", ")}`);

const order = ["Game tools", "Content", "Layout", "Controls", "States and helpers", "Page"];
export const groups = order.map((name) => ({ name: name === "States and helpers" ? "States and motion" : name, id: name.toLowerCase().replace(/\s+/g, "-"), entries: entries.filter((entry) => entry.group === name) }));
export const all = groups.flatMap((entry) => entry.entries);
export const pages = [{ href: "/icons/", label: "Icons" }, { href: "/colours/", label: "Colours and type" }, { href: "/artwork/", label: "Artwork" }];
export const repository = "https://github.com/Gildra-Foundation/components";
