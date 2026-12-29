import assert from "node:assert/strict";
import test from "node:test";
import { foreverRecord, foreverSearch, questRecipients } from "../../lib/forever/database/server.ts";
import { questRecipientMention } from "../../lib/forever/database/questRecipient.ts";

test("the quest and NPC spellings lead to the same turn-in, including older quest translations", async () => {
  const npc = (await foreverRecord("npc", 12696))!;
  for (const q of ["Сенани Громосерд", "Сенани Громовое Сердце", "Senani Thunderheart"]) {
    assert.deepEqual((await foreverSearch({ type: "npc", q })).records.map(row => row.id), [npc.id]);
  }
  for (const id of [2, 235, 742, 6382]) {
    const quest = (await foreverRecord("quest", id))!;
    const mention = questRecipientMention(quest, npc, "ru");
    assert.equal(mention?.href, "/ru/wow/forever/library/npc/12696");
    assert.equal(mention?.name, npc.name.ru);
    assert.equal(questRecipientMention(quest, npc, "en")?.href, "/wow/forever/library/npc/12696");
  }
  assert.equal(questRecipientMention((await foreverRecord("quest", 97985))!, npc, "ru"), undefined);
});

test("both Shipping Label quests stay in the list and show different recipients", async () => {
  const { records } = await foreverSearch({ type: "quest", minLevel: "51", maxLevel: "60" });
  for (const lang of ["en", "ru"] as const) {
    const recipients = await questRecipients(records, lang);
    assert.equal(recipients.get(98247), (await foreverRecord("npc", 256390))!.name[lang]);
    assert.equal(recipients.get(98248), (await foreverRecord("npc", 256386))!.name[lang]);
    assert.notEqual(recipients.get(98247), recipients.get(98248));
    assert.equal(recipients.has(7905), false);
  }
});
