import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import entries from "../../data/wow/mythic-reviews/entrances.json";
import guides from "../../data/wow/mythic-reviews/fieldGuide.json";
import mdt from "../../data/wow/mythic-reviews/mdt.json";
import combat from "../../data/wow/mythic-reviews/combat.json";
import { pullMapModel } from "../../components/wow/mythic/pullMapModel.ts";
import type { FieldGuide } from "../../components/wow/mythic/dungeonCombatIntel.types";
import { bookKey } from "../../components/wow/mythic/guideCopy.ts";

const slugs = Object.keys(mdt) as (keyof typeof mdt)[];
test("season catalog covers the entire key pool", () => {
  assert.equal(slugs.length, 8);
  assert.equal(slugs.flatMap((k) => guides[k].bosses).length, 28);
  assert.equal(slugs.flatMap((k) => guides[k].loot).length, 207);
  assert.equal(new Set(slugs.map(bookKey)).size, 8);
});
for (const k of slugs)
  test(k + " links journal, map, models and rewards by stable ID", () => {
    const guide: FieldGuide = guides[k],
      gate = entries[k],
      enemies = combat[k].enemies;
    const ids = new Set(enemies.map((x) => x.npcId));
    const model = pullMapModel(mdt[k]);
    assert.equal(model.authored, k !== "temple-of-sethraliss");
    assert.ok(model.pulls.length);
    for (const n of mdt[k].nodes) assert.ok(ids.has(n.npcId));
    for (const b of guide.bosses) {
      assert.ok(b.name.en && b.name.ru && b.npc.every((id) => ids.has(id)));
      assert.ok(guide.loot.some((x) => x.boss === b.id));
    }
    for (const x of guide.loot) {
      assert.ok(x.name.en && x.name.ru && guide.bosses.some((b) => b.id === x.boss));
      assert.ok(existsSync(new URL("../../public/assets/wow/mythic/rewards/" + x.id + ".jpg", import.meta.url)));
    }
    for (const e of enemies) {
      assert.ok(e.displayId && e.portraitUrl && guide.units[e.npcId]);
      for (const a of e.abilities) assert.ok(guide.spells[a.spellId] && a.name.ru && a.name.en);
    }
    for (const a of [gate, gate.continent]) {
      assert.ok(a.x > 0 && a.x < 1 && a.y > 0 && a.y < 1);
      for (const lang of ["", "ru/"])
        for (let i = 0; i < 12; i++)
          assert.ok(
            existsSync(
              new URL(`../../public/maps/tiles/${lang}${a.map}/2/${i % 4}_${Math.floor(i / 4)}.webp`, import.meta.url),
            ),
          );
    }
  });

test("every map encounter resolves to a pull and every extra enemy keeps its localized abilities", async () => {
  const placeholders = new Set([169, 11686, 16956, 46710, 51418, 55649, 76137, 83574, 141000]);
  const { buildReviewedPull } = await import("../../components/wow/mythic/mdtPullIntel.ts");
  for (const slug of slugs) {
    const { pulls } = pullMapModel(mdt[slug]);
    for (const boss of guides[slug].bosses)
      assert.ok(pulls.some((group) => group.some((node) => boss.npc.includes(node.npcId))));
    const catalogue = combat[slug] as Parameters<typeof buildReviewedPull>[1];
    for (const locale of ["ru", "en"] as const) {
      for (const enemy of catalogue.enemies) {
        const card = buildReviewedPull([{ npcId: enemy.npcId, name: enemy.name.en }], catalogue, locale);
        assert.equal(card.enemies[0].name, enemy.name[locale]);
        const { displayId, portraitUrl } = card.enemies[0];
        if (enemy.displayId && placeholders.has(enemy.displayId)) {
          assert.equal(displayId, undefined);
          assert.match(portraitUrl ?? "", /\/spell-.*\.jpg$/);
        } else {
          assert.equal(displayId, enemy.displayId);
          if (portraitUrl !== enemy.portraitUrl || displayId === 108318 || displayId === 85677)
            assert.equal(portraitUrl, `/assets/wow/mythic/briefings/viewer-${displayId}.png`);
        }
        assert.ok(portraitUrl && existsSync(new URL("../../public" + portraitUrl, import.meta.url)));
        assert.deepEqual(
          card.mechanics.map((a) => a.name),
          enemy.abilities.map((a) => a.name[locale]),
        );
      }
    }
  }
});
