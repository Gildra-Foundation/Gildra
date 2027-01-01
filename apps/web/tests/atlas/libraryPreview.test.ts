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

it("keeps a Latin instance title with the Russian guide and map in its preview", async () => {
  const guide = { name: "Midnight", resolvedDescription: "Битва началась." };
  const blocks = [{ type: "description", text: guide.resolvedDescription }, { type: "world_info" }];
  globalThis.fetch = async () => Response.json({ name: guide.name, type: "instance", resolvedLocale: "ru_RU",
    localizations: { ru_RU: guide }, tooltip: { blocks } });
  const preview = await loadRecordPreview("instance", "ru");
  assert.equal(preview?.name, "Midnight");
  assert.equal(preview?.description, guide.resolvedDescription);
  assert.deepEqual(preview?.tooltip?.blocks, blocks);
});

it("only opens a map preview when the world block has a verified plan", async () => {
  const block = { type: "world_info", map_pictures: [] as object[] };
  globalThis.fetch = async () => Response.json({ name: "Prison", type: "map", tooltip: { blocks: [block] } });
  assert.equal(await loadRecordPreview("map-empty", "en"), null);
  block.map_pictures.push({ ui_map_id: 2669, image_url: "/maps/tiles/2669/0/0_0.webp" });
  assert.deepEqual((await loadRecordPreview("map-plan", "en"))?.tooltip?.blocks, [block]);
});
