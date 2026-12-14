import { test } from "node:test";
import assert from "node:assert/strict";
import { foreverRaids } from "../../components/wow/forever/instanceData.ts";
import { roles, composition } from "../../components/wow/forever/raids/composition.ts";
import { compositionCopy } from "../../components/wow/forever/raids/compositionCopy.ts";

for (const { id, players } of foreverRaids) {
  test(id + " lineup matches raid size and both languages", () => {
    assert.equal(roles.reduce((n, role) => n + composition[id][role], 0), players);
    assert.ok(compositionCopy.ru[id] && compositionCopy.en[id]);
  });
}
