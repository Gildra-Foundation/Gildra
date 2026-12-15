import { atlasScenes } from "@/lib/atlas/scenes";
import { instanceArt } from "@/components/wow/forever/instanceArt";
import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n-paths";
import { newDungeons, returningDungeonDetails } from "@/components/wow/forever/instanceData";
import { instanceName } from "@/components/wow/forever/instanceLocalization";
import { pairedAlternates, pageOpenGraph } from "./metadata";

export function dungeonPreview(lang: Lang, title: string, description: string, path: string, slug?: string): Metadata {
  const scene = slug && instanceArt(slug);
  const { src, width, height } = scene || { src: atlasScenes.foreverDungeons.art, width: 1672, height: 941 };
  const url = process.env.GILDRA_DEV_DUNGEON_PREVIEWS === "1" ? `https://dev.wowarcana.com${src}` : src;
  const images = [{ url, width, height, alt: title }];
  return {
    openGraph: { ...pageOpenGraph(lang, { title, description, path }), images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Describe the existing guide and its published level band, in the reader's language. */
export function foreverDungeonMetadata(lang: Lang, slug: string): Metadata {
  const dungeon = [...newDungeons, ...returningDungeonDetails].find((entry) => entry.slug === slug);
  if (!dungeon) return {};
  const name = instanceName(dungeon.name, lang);
  const title = lang === "ru"
    ? `${name}: гайд по подземелью — WoW Forever | WowArcana`
    : `${name} Dungeon Guide — WoW Forever | WowArcana`;
  const description = lang === "ru"
    ? `${name} в WoW Forever: вход, карта и тактика боссов подземелья для уровней ${dungeon.min}–${dungeon.max}.`
    : `${name} in WoW Forever: entrance, map and dungeon boss tactics for levels ${dungeon.min}–${dungeon.max}.`;
  const alternates = pairedAlternates(lang, `/wow/forever/dungeons/${slug}`);
  return { title, description, alternates, ...dungeonPreview(lang, title, description, String(alternates.canonical), slug) };
}
