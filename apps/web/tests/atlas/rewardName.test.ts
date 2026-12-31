import assert from "node:assert/strict";
import { test } from "node:test";
import { rewardName } from "../../lib/platform/catalog/rewardName.ts";

test("reward set titles use localized items and quantities", () => {
  const type = "quest_reward_package";
  assert.equal(rewardName([{ type, items: [{ name: "Кольцо", quantity: 1 }] }]), "Кольцо");
  assert.equal(rewardName([{ type, items: [{ name: "Ring", quantity: 2 }, { name: "Stone" }, { name: "Gold" }] }]), "Ring ×2, Stone +1");
  assert.equal(rewardName([{ type, items: [null, { name: "" }] }]), "");
});
