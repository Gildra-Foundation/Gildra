import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { localGameIcon } from "../../lib/games/wow/gameIcon.ts";
import { localeQuery } from "../../components/platform/locale/useLocaleQuery.ts";
import { footerLanguageHref } from "../../components/atlas/footerLanguageHref.ts";
import { mistsClasses } from "../../lib/wow/mists/data.ts";
import { mistsBuildQuery, parseMistsBuild, toggleMistsTalent } from "../../lib/wow/mists/types.ts";

test("every class has six tiers of three talents with text and icons in both languages", () => {
  assert.equal(mistsClasses.length, 11);
  for (const cls of mistsClasses) {
    // Death Knights start at 55 and meet their first three tiers at 56, 57 and 58.
    assert.deepEqual(cls.tiers.map(tier => tier.level), cls.slug === "death-knight" ? [56, 57, 58, 60, 75, 90] : [15, 30, 45, 60, 75, 90], cls.slug);
    for (const tier of cls.tiers) {
      assert.equal(tier.talents.length, 3, `${cls.slug} ${tier.level}`);
      for (const talent of tier.talents) {
        for (const lang of ["en", "ru"] as const) {
          assert.ok(talent.name[lang] && talent.description[lang], `${talent.name.en} ${lang}`);
          assert.ok(!/\$[a-z0-9{]/i.test(talent.description[lang]), `${talent.name.en} ${lang}: template token`);
        }
        assert.doesNotMatch(talent.description.ru, /сек\.\.(?!\.)/, talent.name.ru);
        assert.match(talent.icon, /^https:\/\/render\.worldofwarcraft\.com\//);
      }
    }
    assert.ok(cls.specs.length >= 3 && cls.specs.length <= 4, cls.slug);
    assert.match(cls.color, /^#[0-9a-f]{6}$/);
  }
});

test("a build round-trips through the address and flags unknown choices", () => {
  const mage = mistsClasses.find(cls => cls.slug === "mage")!;
  const build = parseMistsBuild(mage, "fire", "120301");
  assert.deepEqual(build, { spec: "fire", picks: [1, 2, 0, 3, 0, 1] });
  assert.equal(mistsBuildQuery(build), "?spec=fire&talents=120301");
  assert.deepEqual(parseMistsBuild(mage, "holy", "9x4"), { spec: null, picks: [0, 0, 0, 0, 0, 0], damaged: [0, 1, 2, 3, 4, 5], invalidSpec: true });
  assert.equal(mistsBuildQuery({ spec: null, picks: [0, 0, 0, 0, 0, 0] }), "");
});

test("both locale links retain the active Mists build, including picks made after page load", () => {
  const mage = mistsClasses.find(cls => cls.slug === "mage")!;
  const build = { spec: "fire", picks: [2, 3, 0, 0, 0, 2] };
  const query = mistsBuildQuery(build);
  const path = "/wow/mists/talents/mage";
  for (const [from, to, target] of [[path, "ru", "/ru" + path], ["/ru" + path, "en", path]] as const) {
    const href = footerLanguageHref(from, to) + localeQuery(from, query + "&ignored=1");
    assert.equal(href, target + query);
    const params = new URL(href, "https://wowarcana.com").searchParams;
    assert.deepEqual(parseMistsBuild(mage, params.get("spec"), params.get("talents")), build);
    assert.equal(localeQuery(from, ""), "");
  }
  assert.equal(localeQuery("/account", query), "");
  assert.equal(localeQuery(null, query), "");
});

test("a broken Mists tier survives reload until it is repaired", () => {
  const warrior = mistsClasses.find(cls => cls.slug === "warrior")!;
  const build = parseMistsBuild(warrior, "arms", "13X331");
  assert.deepEqual(build.damaged, [2]);
  assert.deepEqual(build.picks, [1, 3, 0, 3, 3, 1]);
  assert.equal(mistsBuildQuery(build), "?spec=arms&talents=13X331");
  assert.equal(parseMistsBuild(warrior, "arms", "130331").damaged, undefined);
});

test("an unknown spec and an extra seventh digit do not hide the six readable Mists tiers", () => {
  const druid = mistsClasses.find(cls => cls.slug === "druid")!;
  assert.deepEqual(parseMistsBuild(druid, "fire", "1231233"), {
    spec: null, picks: [1, 2, 3, 1, 2, 3], invalidSpec: true, extraTalents: true,
  });
  assert.equal(parseMistsBuild(druid, undefined, "0000000").extraTalents, true);
  assert.equal(parseMistsBuild(druid, "fire", "").invalidSpec, true);
});

test("Asphyxiate resolves to its shipped icon even when Classic render is unavailable", () => {
  const dk = mistsClasses.find(cls => cls.slug === "death-knight")!;
  const talent = dk.tiers[2].talents.find(row => row.spellId === 108194)!;
  const src = localGameIcon(talent.icon);
  assert.match(src, /^\/assets\/.+\/ability_deathknight_asphixiate\.jpg$/);
  assert.ok(existsSync("public" + src));
  const other = dk.tiers[2].talents[0].icon;
  assert.equal(localGameIcon(other), other);
});

test("explicit Mists choices replace or clear just the inspected tier", () => {
  const druid = mistsClasses.find(cls => cls.slug === "druid")!;
  const build = parseMistsBuild(druid, "balance", "212122");
  const changed = toggleMistsTalent(build, 5, 2);
  assert.equal(mistsBuildQuery(build), "?spec=balance&talents=212122");
  assert.equal(mistsBuildQuery(changed), "?spec=balance&talents=212123");
  assert.equal(mistsBuildQuery(toggleMistsTalent(changed, 5, 2)), "?spec=balance&talents=212120");
  const damaged = parseMistsBuild(druid, "balance", "21X12X");
  assert.equal(mistsBuildQuery(toggleMistsTalent(damaged, 5, 1)), "?spec=balance&talents=21X122");
});
