import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { loadRecordPreview } from "@/components/database/loadRecordPreview";

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

it("allows retry after a transport failure and projects the same untranslated quest in the preview", async () => {
  let attempts = 0;
  const facts = { type: "quest_info", requirements: { min_level: 80 }, rewards: [{ type: "experience", amount: 17650 }] };
  globalThis.fetch = async () => ++attempts === 1 ? new Response("", { status: 503 }) :
    Response.json({ name: "Midnight (80) E", type: "quest", tooltip: { blocks: [{ type: "name" }, facts] } });
  await assert.rejects(loadRecordPreview("retry", "ru"));
  const view = await loadRecordPreview("retry", "ru");
  assert.equal(view?.name, "Midnight (80) E");
  assert.deepEqual(view?.tooltip?.blocks, [facts]);
  assert.equal(attempts, 2);
});

it("offers the record page instead of opening a blank tooltip for a name-only record", async () => {
  globalThis.fetch = async () => Response.json({ name: "Thrall", type: "creature", tooltip: { blocks: [{ type: "name" }, { type: "provenance" }] } });
  assert.equal(await loadRecordPreview("empty", "en"), null);
});
