import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { tierCopy } from "../../components/blocks/wow/tierWorkspace/tierCopy.ts";
import { fromTierEntry, groupByTier, listColumns, specInfo, tierWeight } from "../../components/blocks/wow/tierWorkspace/tierBoardRows.ts";
import type { TierEntry } from "../../lib/platform/games/intelligence.ts";

const entry = (rank: number, tier: string, extra: Partial<TierEntry> = {}): TierEntry => ({
  rank, tier, role: "dps", className: "Mage", classSlug: "mage", specName: `Spec ${rank}`, specSlug: `spec-${rank}`, sourceUrl: "", ...extra,
});

describe("tier board rows", () => {
  it("orders tiers S+ … F with unknown labels last", () => {
    const labels = ["B", "A", "S", "A+", "F", "?", "S+", "A-", "D", "C"];
    assert.deepEqual([...labels].sort((a, b) => tierWeight(a) - tierWeight(b)), ["S+", "S", "A+", "A", "A-", "B", "C", "D", "F", "?"]);
  });

  it("groups by tier label and keeps the source order inside a row", () => {
    const rows = groupByTier([entry(3, "A"), entry(1, "S"), entry(2, "A+"), entry(5, "a"), entry(4, "A")]);
    assert.deepEqual(rows.map((row) => [row.tier, row.entries.map((item) => item.rank)]), [["S", [1]], ["A+", [2]], ["A", [3, 4, 5]]]);
  });

  it("treats a published popularity of 0 and a missing max key as absent", () => {
    const board = fromTierEntry(entry(1, "S", { popularity: 0, maxKey: 0, score: 10, averageDps: 5 }), {});
    assert.equal(board.popularity, undefined);
    assert.equal(board.maxKey, undefined);
    assert.equal(board.rate, 5);
    const columns = listColumns([board]);
    assert.deepEqual([columns.score, columns.rate, columns.popularity, columns.maxKey, columns.trend, columns.sim], [true, true, false, false, false, false]);
  });

  it("uses HPS for healers and the localized names, hero trees and talents slug of the spec", () => {
    const names = { "frost-mage": { specName: "Лёд", className: "Маг", heroes: ["Ткач заклинаний", "Буревестник"] as [string, string], talents: "frost-mage" } };
    const board = fromTierEntry(entry(1, "A", { role: "healer", specSlug: "frost", averageHps: 9, averageDps: 3 }), names);
    assert.equal(board.rate, 9);
    assert.equal(board.specName, "Лёд");
    assert.equal(specInfo(names, "mage", "frost")?.talents, "frost-mage");
    assert.equal(specInfo(names, "mage", "fire"), undefined);
  });
});

import { listParams, sourceKey, isTierMode, isBracket, tierRole } from "../../components/blocks/wow/tierWorkspace/tierSourceKeys.ts";

describe("tier source requests", () => {
  it("allows healer comparisons but always reopens a supported simulation role", () => {
    assert.equal(tierRole("healer", false), "healer");
    assert.equal(tierRole("healer", true), "dps");
    assert.equal(tierRole("tank", true), "tank");
    assert.equal(tierRole("dps", true), "dps");
  });

  it("keys a list by every part its mode uses", () => {
    assert.equal(sourceKey({ source: "wowhead", mode: "mythic_plus" }), "wowhead|mythic_plus");
    assert.equal(sourceKey({ source: "ugg", mode: "raid", difficulty: "raid_myth" }), "ugg|raid|raid_myth");
    assert.equal(sourceKey({ source: "gildra", mode: "pvp", bracket: "shuffle", region: "eu" }), "gildra|pvp|shuffle|eu");
    assert.notEqual(sourceKey({ source: "gildra", mode: "pvp", bracket: "3v3" }), sourceKey({ source: "gildra", mode: "pvp", bracket: "2v2" }));
  });

  it("asks the API for the source, bracket and region of the open tab", () => {
    assert.equal(listParams({ source: "gildra", mode: "pvp", bracket: "blitz", region: "all" }, "healer").toString(), "activity=pvp&role=healer&limit=60&bracket=blitz");
    assert.equal(listParams({ source: "murlok", mode: "pvp", bracket: "rbg", region: "us" }, "dps").toString(), "activity=pvp&role=dps&limit=60&source=murlok&bracket=rbg&region=us");
    // Only u.gg and wow.gg split raids by difficulty.
    assert.equal(listParams({ source: "wowhead", mode: "raid", difficulty: "raid_myth" }, "tank").get("difficulty"), null);
    assert.equal(listParams({ source: "wowgg", mode: "raid", difficulty: "raid_myth" }, "tank").get("difficulty"), "raid_myth");
    const slice = listParams({ source: "wowgg", mode: "mythic_plus", selection: { type: "dungeon", id: "12", addon: "midnight", keyType: "high" } }, "dps");
    assert.deepEqual([slice.get("selectionType"), slice.get("selectionId"), slice.get("keyType")], ["dungeon", "12", "high"]);
  });

  it("accepts only known modes and brackets from the URL", () => {
    assert.equal(isTierMode("pvp"), true);
    assert.equal(isTierMode("arena"), false);
    assert.equal(isBracket("shuffle"), true);
    assert.equal(isBracket("5v5"), false);
  });

  it("reads the arena numbers and the source's change marker", () => {
    const board = fromTierEntry(entry(1, "S", { rating: 2650.5, players: 120, winRate: 0.56, change: "up", sources: 7 }), {});
    assert.deepEqual([board.rating, board.players, board.winRate, board.change, board.sources], [2650.5, 120, 0.56, "up", 7]);
    const columns = listColumns([board]);
    assert.deepEqual([columns.rating, columns.players, columns.winRate, columns.change], [true, true, true, true]);
  });
});

describe("empty arena ranking", () => {
  it("explains the missing source and offers the actual consensus count", () => {
    assert.equal(tierCopy.ru.noArenaData("WowArcana", "tank", "3v3", ""), "У WowArcana пока нет данных по танкам в 3v3.");
    assert.equal(tierCopy.en.noArenaData("WowArcana", "tank", "3v3", "EU"), "WowArcana has no data for tanks in 3v3 (EU) yet.");
    assert.equal(tierCopy.ru.noArenaData("Icy Veins", "tank", "", ""), "У Icy Veins пока нет данных по танкам.");
    assert.equal(tierCopy.en.noArenaData("Icy Veins", "tank", "", ""), "Icy Veins has no data for tanks yet.");
    assert.equal(tierCopy.ru.compareAvailable(6), "Сравнить 6 специализаций");
    assert.equal(tierCopy.ru.compareAvailable(1), "Сравнить 1 специализацию");
    assert.equal(tierCopy.en.compareAvailable(6), "Compare 6 specializations");
  });
});

import { contextKey, tierFilters } from "../../components/blocks/wow/tierWorkspace/tierFilters.ts";
import type { TierContext } from "../../lib/platform/games/intelligence.ts";

describe("wow.gg shared tier filters", () => {
  const dungeon: TierContext = { activity: "mythic_plus", selectionType: "dungeon", selectionId: "12", selectionName: "A", addonName: "Midnight", addonKey: "midnight", recordCount: 1 };
  const all: TierContext = { ...dungeon, selectionType: "all" };
  const raid: TierContext = { ...dungeon, activity: "raid", selectionType: "raid", difficulty: "raid_myth" };
  const boss: TierContext = { ...raid, selectionType: "boss", difficulty: "raid_n10", addonKey: "classic" };
  const contexts = [all, dungeon, raid, boss];

  it("keeps the dungeon and range including ranges across all dungeons", () => {
    const chosen = tierFilters(contexts, "mythic_plus", "ru", contextKey(dungeon), "", "high");
    assert.equal(chosen.queryContext, dungeon);
    assert.equal(chosen.keyType, "high");
    assert.equal(tierFilters(contexts, "mythic_plus", "en", "all:all", "", "low").queryContext, all);
  });

  it("distinguishes a boss and a raid with the same id and validates difficulty", () => {
    const chosen = tierFilters(contexts, "raid", "en", contextKey(boss), "raid_n10", "high");
    assert.equal(chosen.queryContext, boss);
    assert.equal(chosen.difficulty, "raid_n10");
    assert.equal(chosen.keyType, "all");
    assert.equal(tierFilters(contexts, "raid", "ru", contextKey(raid), "raid_hero", "").difficulty, "raid_myth");
  });

  it("drops malformed or foreign selections", () => {
    const invalid = tierFilters(contexts, "mythic_plus", "ru", contextKey(raid), "invalid", "invalid");
    assert.equal(invalid.contextValue, "all:all");
    assert.equal(invalid.keyType, "all");
    assert.equal(invalid.queryContext, undefined);
  });
});

import { tierTrail } from "../../components/blocks/wow/tierWorkspace/tierModes.ts";

describe("tier navigation", () => {
  it("uses the current mode's canonical trail in both languages", () => {
    for (const lang of ["en", "ru"] as const) {
      const root = tierTrail(lang, "mythic_plus");
      assert.equal(root.at(-1)?.label, lang === "ru" ? "Тир-листы" : "Tier lists");
      for (const mode of ["raid", "pvp"] as const) {
        const path = tierTrail(lang, mode);
        assert.equal(path.at(-1)?.label, tierCopy[lang].modes[mode]);
        assert.equal(path.at(-2)?.href, lang === "ru" ? "/ru/tier-lists" : "/tier-lists");
      }
    }
  });
});
