import { test } from "node:test";
import assert from "node:assert/strict";
import { backgroundProfileRequest, profileBudget } from "../../lib/wow/playerProfileBudget.ts";

test("crawler bursts cannot exhaust visitor capacity or move the reset time", () => {
  const take = profileBudget();
  for (let i = 0; i < 50; i++) assert.equal(take(true, 100000 + i), i < 2);
  for (let i = 0; i < 10; i++) assert.equal(take(false, 102000), true);
  assert.equal(take(false, 159999), false);
  assert.equal(take(true, 160000), true);
});

test("visitors may use the whole shared allowance without a second bot quota on top", () => {
  const take = profileBudget();
  for (let i = 0; i < 12; i++) assert.equal(take(false, 100000), true);
  assert.equal(take(true, 100000), false);
  assert.equal(take(false, 100000), false);
});

test("detect automated profile loads without treating a Cubot phone as a crawler", () => {
  for (const agent of ["ExaSearchBot", "ClaudeBot", "SiteCrawler"]) {
    assert.equal(backgroundProfileRequest(new Headers({ "user-agent": agent })), true);
  }
  assert.equal(backgroundProfileRequest(new Headers({ "user-agent": "Mozilla/5.0 (Android; CUBOT)" })), false);
  assert.equal(backgroundProfileRequest(new Headers({ "next-router-prefetch": "1" })), true);
  assert.equal(backgroundProfileRequest(new Headers({ "sec-purpose": "prefetch" })), true);
});
