import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { ForeverSummary } from "../../lib/forever/database/contract.ts";
import { wowIconUrl } from "../../lib/games/wow/assets.ts";
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import test from "node:test";
import { localGameIcon } from "../../lib/games/wow/gameIcon.ts";
import { guideIcon, recordIcon } from "../../lib/forever/database/recordIcon.ts";
import { foreverRecord } from "../../lib/forever/database/server.ts";
import illustrations from "../../lib/forever/database/illustrations.json";
import localIcons from "../../lib/forever/database/localIcons.json";
import quests from "../../components/wow/forever/questFacts.json";
import timeline from "../../components/wow/forever/raids/timeline.json";
import log from "../../components/wow/forever/raids/combatLog.json";
import { raidHubEntries } from "../../components/wow/raid/raidHubData.ts";
import { getRaidGuide } from "../../components/wow/raid/raidGuideData.server.ts";
import { spellIcon } from "../../lib/data/wow/raid/raidLibraryLinks.ts";
import { getDungeonCombatIntel } from "../../components/wow/mythic/dungeonCombatIntel.server.ts";
import { dungeonPageModel } from "../../components/wow/mythic/dungeonPageModel.server.ts";
import { dungeonSlugs } from "../../lib/data/wow/mythic/dungeonRoutes.ts";

function local(src?: string) {
  assert.ok(src?.startsWith("/") && existsSync("public" + src), String(src));
}

test("Forever uses local files where available and never uses the question mark", () => {
  for (const icon of localIcons) local(recordIcon({ type: "spell", icon, id: 1 }));
  for (const type of ["npc", "quest", "item", "spell", "recipe"] as const) {
    const src = recordIcon({ type, icon: 134400, id: -1 });
    local(src);
    assert.ok(src.endsWith(`type-${type}.webp`));
  }
});

test("Every dungeon reward has its own local picture even without a library page", async () => {
  for (const quest of Object.values(quests)) for (const item of quest.items) {
    const src = recordIcon(await foreverRecord("item", item.id) ?? { type: "item", id: item.id });
    local(src);
    assert.ok(!src.includes("type-item"), String(item.id));
  }
});

test("Raid timeline, related abilities and enemy casts have Forever spell art", () => {
  const ids = new Set(log.flatMap(row => row.casts.map(cast => cast.id)));
  for (const block of Object.values(timeline)) for (const event of block.events) {
    if ("spell" in event && event.spell) ids.add(event.spell.id);
    if ("related" in event) for (const skill of event.related ?? []) ids.add(skill.spell.id);
  }
  for (const id of ids) local(guideIcon("spell", id));
});

test("Retail raid casts, Mythic+ portraits and spell icons resolve on disk", () => {
  for (const { slug } of raidHubEntries) for (const boss of getRaidGuide(slug).bosses) {
    for (const enemy of boss.enemies) if (enemy.cast) local(spellIcon(enemy.cast.spellId));
    for (const mechanic of boss.mechanics) if (mechanic.spellId) local(mechanic.icon);
  }
  for (const slug of dungeonSlugs) {
    for (const unit of Object.values(dungeonPageModel(getDungeonCombatIntel({ slug }), "en").units)) {
      local(unit.portrait);
      for (const cast of unit.casts) local(cast.icon);
    }
  }
});

test("Retail mount aliases apply only to known Blizzard filenames", () => {
  const root = "https://render.worldofwarcraft.com/eu/icons/56/";
  for (const name of ["unknown_7754350", "unknown_7933423", "unknown_7958551", "unknown_8199011",
    ...["teal", "purple", "green", "blue"].map(color => "inv_trikebakermount_" + color)]) {
    local(localGameIcon(root + name + ".jpg"));
  }
  assert.equal(localGameIcon(root + "unknown_1.jpg"), root + "unknown_1.jpg");
  assert.equal(localGameIcon("/v1/media/unknown_7754350.jpg"), "/v1/media/unknown_7754350.jpg");
});

test("Retail healer rotations and Eyestalker use available local textures", () => {
  for (const name of ["inv_121_trinket_raid_ulatek_ritualvessel", "spell_priest_power-word", "unknown_8284180"]) {
    local(wowIconUrl(name));
  }
});

test("Every Forever database summary resolves to an installed icon", () => {
  const sources = new Set<string>();
  for (const type of ["item", "spell", "npc", "quest", "recipe"]) {
    const file = readFileSync(`data/wow/forever/database/${type}/index.json.gz`);
    const rows: ForeverSummary[] = JSON.parse(gunzipSync(file).toString("utf8"));
    assert.ok(rows.length);
    for (const row of rows) {
      const src = recordIcon(row);
      if (type === "item" || type === "spell") assert.ok(!src.includes("/type-"), type + row.id);
      sources.add(src);
    }
  }
  for (const src of sources) local(src);
});

test("Forever substitutes resolve locally only for the intended records", async () => {
  for (const type of ["item", "spell"] as const) {
    for (const [key, fileId] of Object.entries(illustrations[type])) {
      const row = await foreverRecord(type, Number(key));
      assert.ok(row, type + key);
      const src = recordIcon(row);
      local(src);
      assert.equal(src.split("/").pop()?.split(".")[0], String(fileId), type + key);
      assert.equal(guideIcon(type, row.id), undefined);
      assert.equal(recordIcon({ ...row, localIcon: "/original.webp" }), "/original.webp");
      assert.equal(recordIcon({ ...row, icon: localIcons[0] }), `/images/wow/forever/icons/${localIcons[0]}.webp`);
    }
  }
  assert.ok(recordIcon({ type: "spell", id: 1217 }).endsWith("type-spell.webp"));
});
