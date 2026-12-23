import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { staticPaths } from "../../lib/games/wow/sitemap.ts";
import { identifyRotationAbility, isRotationIndexable, rotationAbilityRecord, russianAbilityNames } from "../../lib/platform/rotation/abilityRecords.ts";
import { localizeRotationCatalog } from "../../lib/platform/rotation/locale.ts";
import { rotationPageMetadata } from "../../lib/platform/rotation/pageMetadata.ts";
import type { RotationPreset } from "../../lib/platform/rotation/types.ts";
import { talentPageMetadata } from "../../lib/talentPageMetadata.ts";
import { talentSpecThemes } from "../../lib/talentSpecThemes.ts";

type Records = Record<string, Record<string, { spellId: number; icon: string; en: string; ru: string } | null>>;
const specs = (JSON.parse(readFileSync(new URL("../../data/wow/rotation/abilities.json", import.meta.url), "utf8")) as { specs: Records }).specs;
const key = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

describe("rotation: abilities and search engines", () => {
  it("every specialization is in the map, every ability has a spell, an icon and both names", () => {
    assert.deepEqual(Object.keys(specs).sort(), talentSpecThemes.map(({ slug }) => slug).sort());
    for (const [slug, abilities] of Object.entries(specs)) for (const [token, record] of Object.entries(abilities)) {
      if (!record) continue;
      const where = `${slug} ${token}`;
      assert.ok(Number.isInteger(record.spellId) && record.spellId > 0, where);
      assert.match(record.icon, /^[a-z0-9_-]+$/, where);
      assert.match(record.ru, /[А-Яа-яЁё]/, where);
      assert.doesNotMatch(record.en, /[А-Яа-яЁё]/, where);
      // The name is the token's own; Devourer's Metamorphosis is the game's "Void Metamorphosis".
      assert.ok(key(record.en).includes(key(token)), `${where}: ${record.en}`);
    }
  });

  it("one ability has different spells where the game has them", () => {
    assert.equal(rotationAbilityRecord("arms-warrior", "execute")?.spellId, 163201);
    assert.equal(rotationAbilityRecord("fury-warrior", "execute")?.spellId, 5308);
    assert.equal(rotationAbilityRecord("arms-warrior", "no-such-ability"), undefined);
    assert.equal(rotationAbilityRecord("no-such-spec", "execute"), undefined);
  });

  it("the sitemap lists every talent calculator and exactly the rotations open to search engines", () => {
    const paths = staticPaths();
    for (const theme of talentSpecThemes) {
      const open = isRotationIndexable(theme.slug);
      assert.ok(paths.includes(`/talents/${theme.slug}`), theme.slug);
      assert.equal(paths.includes(`/wow/rotation/${theme.slug}`), open, theme.slug);
      for (const lang of ["en", "ru"] as const) assert.deepEqual(rotationPageMetadata(theme, lang).robots, open ? undefined : { index: false, follow: true }, theme.slug);
    }
    assert.deepEqual(talentSpecThemes.filter(({ slug }) => !isRotationIndexable(slug)), []);
    // A healer's page without combat logs closes itself.
    for (const theme of talentSpecThemes.filter(({ role }) => role === "healer")) assert.deepEqual(rotationPageMetadata(theme, "en", false).robots, { index: false, follow: true }, theme.slug);
    assert.equal(isRotationIndexable("no-such-spec"), false);
  });

  it("titles and descriptions are unique, fit a search result and name the page's own address", () => {
    for (const lang of ["en", "ru"] as const) {
      const seen = new Set<string>();
      for (const theme of talentSpecThemes) {
        const pages = [
          [`/wow/rotation/${theme.slug}`, rotationPageMetadata(theme, lang)],
          [`/talents/${theme.slug}`, talentPageMetadata(theme, lang)],
        ] as const;
        for (const [path, meta] of pages) {
          const title = String(meta.title), description = String(meta.description);
          for (const value of [title, description]) {
            assert.ok(!seen.has(value), value);
            seen.add(value);
            assert.doesNotMatch(value, /\bLab\b|лаборатор|undefined/i, value);
          }
          assert.ok(title.length <= 65, `${title.length} ${title}`);
          assert.ok(description.length >= 100 && description.length <= 170, `${description.length} ${description}`);
          for (const name of lang === "ru" ? [theme.specNameRu, theme.classNameRu] : [theme.specName, theme.className]) assert.ok(title.includes(name), title);
          const own = lang === "ru" ? `/ru${path}` : path;
          assert.equal(meta.alternates?.canonical, own);
          assert.deepEqual(meta.alternates?.languages, { en: path, ru: `/ru${path}`, "x-default": path });
          assert.equal((meta.openGraph as { url?: string } | undefined)?.url, own);
        }
      }
    }
  });

  it("a worker's list gets the game's names, spells and icons in both languages", () => {
    const worker = { id: "reapers-mark", name: "Reapers Mark", hint: "SimulationCraft priority action", iconUrl: "" };
    const ability = identifyRotationAbility("blood-death-knight", worker);
    assert.deepEqual(ability, { id: "reapers-mark", name: "Reaper's Mark", hint: "", iconUrl: "https://render.worldofwarcraft.com/eu/icons/56/5927621.jpg", spellId: 439843 });
    const preset = { slug: "blood-death-knight", abilities: [ability] } as RotationPreset;
    const russian = localizeRotationCatalog(preset, russianAbilityNames(preset), "ru");
    assert.deepEqual(russian.abilities, [{ ...ability, name: "Метка жнеца" }]);
    assert.equal(russian.gameLabels?.reapersmark, "Метка жнеца");
    // Without a record the worker's name stays, in the game's spelling.
    assert.deepEqual(identifyRotationAbility("havoc-demon-hunter", { id: "pick-up-fragment", name: "Pick Up Fragment", hint: "x", iconUrl: "" }), { id: "pick-up-fragment", name: "Pick Up Fragment", hint: "", iconUrl: "/images/wow/catalog-icons/ability_demonhunter_shatteredsouls.jpg" });
  });
});
