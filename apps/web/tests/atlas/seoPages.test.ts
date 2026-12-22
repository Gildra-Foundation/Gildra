import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classMetadata, specMetadata } from "../../components/wow/classes/classMetadata.ts";
import { newDungeons, foreverRaids, returningDungeonDetails } from "../../components/wow/forever/instanceData.ts";
import { tierModeMeta } from "../../components/blocks/wow/tierWorkspace/tierModes.ts";
import { PVP_BRACKETS } from "../../components/blocks/wow/tierWorkspace/tierSourceKeys.ts";
import { midnightClasses, midnightLairEncounters, midnightSpecializations } from "../../lib/data/wow.ts";
import { foreverClasses } from "../../lib/data/wow/foreverClasses.ts";
import { dungeonSlugs } from "../../lib/data/wow/mythic/dungeonRoutes.ts";
import { professions } from "../../lib/forever/guides/professions.ts";
import { leaderboardSpecMetadata } from "../../lib/games/wow/mplusLeaderboardMetadata.ts";
import { talentSpecThemes } from "../../lib/talentSpecThemes.ts";
import { dungeonMetadata } from "../../lib/seo/dungeonMetadata.ts";
import { foreverDungeonMetadata, foreverRaidMetadata } from "../../lib/seo/foreverDungeonMetadata.ts";
import { summaries } from "../../components/wow/forever/professions/copy.ts";
import { talentClass, foreverTalents } from "../../lib/forever/talents/data.ts";
import { getBoss } from "../../lib/lairs.ts";
import { familyWords, pageWords, type PageWords, type WordedPath } from "../../lib/seo/pageWords.ts";
import { fixedPageMetadata } from "../../lib/seo/pages.ts";
import { worldMapMetadata } from "../../lib/seo/worldMapMetadata.ts";
import { worldMapPages, worldMapBundle } from "../../lib/wow/worldMap/data.server.ts";

type Words = { title?: unknown; description?: unknown };

/** Every page of the site with words of its own (records of the libraries are in recordSeo.test.ts). */
function allWords(lang: "en" | "ru"): [string, Words][] {
  const paths = Object.keys(pageWords) as WordedPath[];
  const maps = new Map(worldMapBundle(lang).maps.map((map) => [map.id, map]));
  return [
    ...paths.map((path): [string, Words] => [path, pageWords[path][lang]]),
    ...midnightClasses.map(({ slug }): [string, Words] => [`class ${slug}`, classMetadata(lang, slug)]),
    ...midnightSpecializations.map((spec): [string, Words] => [`spec ${spec.slug}`, specMetadata(lang, spec.classSlug, spec.slug)]),
    ...talentSpecThemes.map(({ slug }): [string, Words] => [`leaderboard ${slug}`, leaderboardSpecMetadata(slug, lang)]),
    ...dungeonSlugs.map((slug): [string, Words] => [`dungeon ${slug}`, dungeonMetadata(lang, "midnight-season-2", slug)]),
    ...[...newDungeons, ...returningDungeonDetails].map(({ slug }): [string, Words] => [`forever ${slug}`, foreverDungeonMetadata(lang, slug)]),
    ...foreverRaids.map(({ id }): [string, Words] => [`forever ${id}`, foreverRaidMetadata(lang, id)]),
    ...midnightLairEncounters.map((lair): [string, Words] => [`lair ${lair.slug}`, familyWords.lair(lang, getBoss(lair.slug, lang)!.name, lair.kind === "world-boss")]),
    ...foreverClasses.map((entry): [string, Words] => [`forever class ${entry.slug}`, familyWords.foreverClass(lang, entry.name[lang], entry.description[lang])]),
    ...foreverTalents.classes.map(({ slug }): [string, Words] => [`forever talents ${slug}`, familyWords.foreverTalents(lang, talentClass(slug)!.name[lang])]),
    ...professions.map((entry): [string, Words] => [`forever ${entry.slug}`, familyWords.foreverProfession(lang, entry.name[lang], entry.recipes.length, summaries[entry.slug]?.[lang] ?? "")]),
    ["tier-lists", tierModeMeta(lang, "mythic_plus")], ["tier-lists/raid", tierModeMeta(lang, "raid")],
    ...PVP_BRACKETS.map((bracket): [string, Words] => [`tier-lists/${bracket}`, tierModeMeta(lang, "pvp", bracket)]),
    ...worldMapPages().map((map): [string, Words] => [`map ${map.id}`, worldMapMetadata(lang, maps.get(map.id) ?? map)]),
  ];
}

describe("seo: words of every page family", () => {
  for (const lang of ["en", "ru"] as const) {
    it(`${lang}: titles are unique and fit a search result`, () => {
      const seen = new Map<string, string>();
      for (const [page, { title }] of allWords(lang)) {
        const value = String(title ?? "");
        assert.ok(value.length >= 25 && value.length <= 72, `${page}: ${value.length} ${value}`);
        assert.equal(seen.get(value), undefined, `${page} repeats ${seen.get(value)}: ${value}`);
        seen.set(value, page);
      }
      const long = [...seen.keys()].filter((title) => title.length > 65);
      assert.ok(long.length <= seen.size * 0.03, `${long.length} of ${seen.size} titles are cut in a result:\n${long.join("\n")}`);
    });

    it(`${lang}: descriptions are unique and of a snippet's length`, () => {
      const seen = new Map<string, string>();
      for (const [page, { description }] of allWords(lang)) {
        const value = String(description ?? "");
        assert.ok(value.length >= 100 && value.length <= 170, `${page}: ${value.length} ${value}`);
        assert.doesNotMatch(value, /undefined|null|NaN|\s{2}|\.\./, page);
        assert.equal(seen.get(value), undefined, `${page} repeats ${seen.get(value)}: ${value}`);
        seen.set(value, page);
      }
    });
  }

  it("a page's canonical, Open Graph and hreflang name the same address", () => {
    for (const path of Object.keys(pageWords) as WordedPath[]) for (const lang of ["en", "ru"] as const) {
      const meta = fixedPageMetadata(lang, path);
      const own = lang === "ru" ? `/ru${path}` : path;
      assert.equal(meta.alternates?.canonical, own);
      assert.equal(meta.openGraph?.url, own);
      assert.equal(meta.openGraph?.title, (pageWords[path][lang] as PageWords).title);
      assert.deepEqual(meta.alternates?.languages, { en: path, ru: `/ru${path}`, "x-default": path });
    }
  });
});

describe("seo: lists of the hubs", async () => {
  const { hubListLd } = await import("../../lib/seo/hubLists.ts");
  const { staticPaths } = await import("../../lib/games/wow/sitemap.ts");
  const listed = new Set(staticPaths());
  it("every hub lists existing pages once, by a name in the page's language", () => {
    for (const hub of ["raids", "lairs", "mythicPlus", "foreverDungeons", "foreverRaids", "foreverClasses", "foreverProfessions", "mists"] as const) for (const lang of ["en", "ru"] as const) {
      const list = hubListLd(lang, hub) as unknown as { name: string; numberOfItems: number; itemListElement: { name: string; url: string }[] };
      assert.ok(list.name && list.numberOfItems >= 3, `${hub} ${lang}`);
      assert.equal(new Set(list.itemListElement.map((item) => item.url)).size, list.numberOfItems, `${hub} ${lang}`);
      for (const { name, url } of list.itemListElement) {
        const path = new URL(url).pathname;
        assert.equal(path.startsWith("/ru/"), lang === "ru", url);
        assert.ok(listed.has(path.replace(/^\/ru/, "")), `${path} is not a page of the sitemap`);
        assert.ok(name && (lang === "ru" || !/[а-яё]/i.test(name)), `${url}: ${name}`);
      }
    }
  });
});
