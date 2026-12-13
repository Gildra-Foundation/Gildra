import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { foreverDungeonMetadata } from "../../lib/seo/foreverDungeonMetadata.ts";
import { newDungeons, returningDungeonDetails } from "../../components/wow/forever/instanceData.ts";

it("every published Forever dungeon describes its own guide in EN/RU metadata", () => {
  for (const lang of ["en", "ru"] as const) {
    const descriptions = new Set<string>();
    for (const { slug, min, max } of [...newDungeons, ...returningDungeonDetails]) {
      const meta = foreverDungeonMetadata(lang, slug);
      const description = String(meta.description);
      assert.ok(description.includes(`${min}–${max}`));
      assert.ok(description.length >= 60 && description.length <= 170, description);
      assert.ok(!descriptions.has(description), `${lang} ${slug}: duplicate description`);
      descriptions.add(description);
      const path = `${lang === "ru" ? "/ru" : ""}/wow/forever/dungeons/${slug}`;
      assert.equal(meta.alternates?.canonical, path);
      assert.equal(meta.openGraph?.url, path);
      assert.equal(meta.openGraph?.description, description);
      assert.deepEqual(meta.twitter?.images, meta.openGraph?.images);
      const [image] = meta.openGraph?.images as { url: string; width: number }[];
      assert.ok(image.url.includes("/forever/scenes/") && image.width >= 900, slug);
      assert.ok(readFileSync(new URL("../../public" + new URL(image.url, "https://wowarcana.com").pathname, import.meta.url)).length);
      const page = readFileSync(new URL(`../../app/${lang === "ru" ? "ru" : "(site)"}/wow/forever/dungeons/${slug}/page.tsx`, import.meta.url), "utf8");
      assert.ok(page.includes(`foreverDungeonMetadata(lang, "${slug}")`), path);
    }
    assert.equal(descriptions.size, 28);
  }
  assert.deepEqual(foreverDungeonMetadata("en", "missing-dungeon"), {});
});

it("dev can preview unpublished artwork without changing the guide canonical", () => {
  const previous = process.env.GILDRA_DEV_DUNGEON_PREVIEWS;
  try {
    process.env.GILDRA_DEV_DUNGEON_PREVIEWS = "1";
    const meta = foreverDungeonMetadata("ru", "ragefire-chasm");
    assert.equal(meta.alternates?.canonical, "/ru/wow/forever/dungeons/ragefire-chasm");
    const [image] = meta.openGraph?.images as { url: string }[];
    assert.equal(new URL(image.url).origin, "https://dev.wowarcana.com");
  } finally {
    if (previous === undefined) delete process.env.GILDRA_DEV_DUNGEON_PREVIEWS;
    else process.env.GILDRA_DEV_DUNGEON_PREVIEWS = previous;
  }
});
