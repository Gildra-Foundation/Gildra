import { unknownForeverRoute } from "../../lib/forever/routeGuard.ts";
import { strict as assert } from "node:assert";
import test from "node:test";
import { realmsFor, linksFor } from "../../components/platform/navigation/navigationMap.ts";
import entries from "../../components/wow/forever/dungeonEntry.json";
import facts from "../../components/wow/forever/questFacts.json";
import { foreverRecord } from "../../lib/forever/database/server.ts";
import { dungeonQuest } from "../../lib/forever/database/dungeonQuest.ts";
import { spellSchool } from "../../lib/forever/database/spellFacts.ts";
import { entranceTarget } from "../../components/wow/forever/entranceTarget.ts";

test("Every dungeon quest resolves in Forever, even outside the catalog", async () => {
  const ids = new Set<number>();
  for (const [slug, dungeon] of Object.entries(entries)) {
    assert.equal(entranceTarget(slug)?.kind, "dungeons");
    for (const quest of dungeon.quests) {
      const key = quest.url.split("/").pop()!;
      const info = facts[key as keyof typeof facts];
      for (const prefix of ["", "/ru"]) {
        assert.equal(await unknownForeverRoute(`${prefix}/wow/forever/library/quest/${info.id}`), false);
      }
      const result = await foreverRecord("quest", info.id);
      assert.equal(result?.edition, "forever");
      assert.equal(result?.id, info.id);
      assert.equal(result?.type, "quest");
      const guide = dungeonQuest(info.id);
      assert.equal(guide?.name.ru?.split(" · ")[0], quest.ru.split(" · ")[0]);
      assert.equal(guide?.name.en.split(", ")[0], quest.en.split(", ")[0]);
      assert.deepEqual(guide?.description, info.objective);
      ids.add(info.id);
    }
  }
  assert.equal(ids.size, 102);
  assert.equal((await foreverRecord("quest", 1654))?.facts.dungeonGuide, undefined);
  assert.equal(await foreverRecord("quest", 999999999), null);
  assert.equal(await unknownForeverRoute("/ru/wow/forever/library/quest/999999999"), true);
  assert.equal(entranceTarget("hyjal-summit")?.kind, "raids");
});

test("Articles is not offered in either portal or locale", () => {
  for (const path of ["/", "/wow/forever"]) for (const lang of ["en", "ru"] as const) {
    const realms = realmsFor(lang, path);
    assert.ok(realms.length);
    assert.ok(!realms.some(row => row.hub === "/articles" || linksFor(row, lang).some(link => link.href === "/articles")));
  }
});

test("Spell schools do not imply an attack", () => {
  assert.equal(spellSchool("Physical", "ru"), "Физическая школа");
});
