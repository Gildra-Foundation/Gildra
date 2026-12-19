import type { Lang } from "@/lib/i18n-paths";

export const limits = {
  category: 48,
  title: 160,
  summary: 450,
  author: 90,
  slug: 100,
  seo: 140,
  description: 320,
  cover: 1024,
  body: 80000,
};
export type Fields = Record<keyof typeof limits, string>;
export type Article = Fields & {
  lang: Lang;
  published: string;
  modified: string;
};
export type Draft = {
  id: string;
  revision: number;
  fields: Fields;
  live: Article | null;
  locked?: boolean;
  scheduled?: string;
};
export type Result = {
  error?: "invalid" | "conflict" | "failed" | "denied";
  draft?: Draft;
};
export const initial: Fields = {
  category: "",
  title: "",
  summary: "",
  author: "",
  slug: "",
  seo: "",
  description: "",
  cover: "",
  body: "",
};
export function slugFor(title: string) {
  const latin =
    "a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y _ e yu ya".split(
      " ",
    );
  return title
    .toLowerCase()
    .replace(/[а-яё]/g, (c) =>
      c === "ё" ? "e" : latin[c.charCodeAt(0) - 1072].replace("_", ""),
    )
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 100)
    .replace(/^-|-$/g, "");
}
export function fieldsFrom(data: FormData): Fields | null {
  const fields = { ...initial };
  for (const key of Object.keys(limits) as (keyof Fields)[]) {
    const value = data.get(key) ?? (key === "category" ? "" : null);
    if (typeof value !== "string" || value.length > limits[key]) return null;
    fields[key] = value.trim();
  }
  if (
    !fields.title ||
    (fields.cover && !/^https:\/\/[^\s]+$/i.test(fields.cover))
  )
    return null;
  if (fields.cover && !URL.canParse(fields.cover)) return null;
  fields.slug ||= slugFor(fields.title);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fields.slug) || fields.slug === "editor")
    return null;
  return fields;
}

export const covers = [
  ["dungeon", "Подземелья", "Dungeons"],
  ["raid-wow-optimized", "Рейды", "Raids"],
  ["talents-hall-20261106-768", "Таланты", "Talents"],
  ["prey-eversong-20261106", "Вечная Песня", "Eversong"],
  ["forever-old-road-20261111-768", "Forever", "Forever"],
  ["classes-heroes-20261106", "Классы", "Classes"],
  ["tier-lists-war-room-20261106", "Тактика", "Strategy"],
  ["archive", "Библиотека", "Library"],
  ["forever-crafthall-20261111-768", "Ремёсла", "Crafting"],
  ["transmog-wardrobe-20261106", "Трансмогрификация", "Transmog"],
].map(([file, ru, en]) => ({
  url: "https://dev.wowarcana.com/assets/wow/loading/" + file + ".webp",
  ru,
  en,
}));
export const wordCount = (text: string) =>
  text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
export const minutes = (count: number) => Math.max(1, Math.ceil(count / 200));
export type Snapshot = { revision: number; fields: Fields; saved: string };
