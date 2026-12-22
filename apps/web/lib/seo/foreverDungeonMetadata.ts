import type { Metadata } from "next";
import { atlasScenes } from "@/lib/atlas/scenes";
import { instanceArt } from "@/components/wow/forever/instanceArt";
import type { Lang } from "@/lib/i18n-paths";
import { foreverRaids, newDungeons, returningDungeonDetails } from "@/components/wow/forever/instanceData";
import { instanceName } from "@/components/wow/forever/instanceLocalization";
import { pairedAlternates, pageOpenGraph } from "./metadata";
import { familyWords, type PageWords } from "./pageWords";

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

/** A guide of the section: its words, canonical pair and the picture of the place itself. */
function guideMetadata(lang: Lang, words: PageWords, path: string, slug: string): Metadata {
  const alternates = pairedAlternates(lang, path);
  return { ...words, alternates, ...dungeonPreview(lang, words.title, words.description, String(alternates.canonical), slug) };
}

/** Describe the existing guide and its published level band, in the reader's language. */
export function foreverDungeonMetadata(lang: Lang, slug: string): Metadata {
  const dungeon = [...newDungeons, ...returningDungeonDetails].find((entry) => entry.slug === slug);
  if (!dungeon) return {};
  return guideMetadata(lang, familyWords.foreverDungeon(lang, instanceName(dungeon.name, lang), dungeon), `/wow/forever/dungeons/${slug}`, slug);
}

export function foreverRaidMetadata(lang: Lang, id: (typeof foreverRaids)[number]["id"]): Metadata {
  const raid = foreverRaids.find((entry) => entry.id === id)!;
  return guideMetadata(lang, familyWords.foreverRaid(lang, instanceName(raid.name, lang), raid), `/wow/forever/raids/${id}`, id);
}
