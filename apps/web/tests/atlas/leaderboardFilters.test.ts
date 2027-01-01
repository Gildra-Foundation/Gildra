import { test } from "node:test";
import assert from "node:assert/strict";
import { classesForRole, leaderboardRoleOf, leaderboardRoles, leaderboardSearch, parseLeaderboardQuery } from "../../lib/games/wow/mplusLeaderboardView.ts";

test("the leaderboard offers only classes with a compatible specialization", () => {
  for (const role of leaderboardRoles) {
    for (const item of classesForRole(role)) assert.ok(item.specs.some((spec) => leaderboardRoleOf(spec.theme) === role));
  }
  assert.equal(classesForRole().length, 13);
  assert.equal(classesForRole("tank").length, 6);
  assert.ok(!classesForRole("tank").some((item) => item.classId === 8));
});

test("incompatible stale URLs keep the selected role; fixed boards keep their specialization", () => {
  const params = { role: "tank", class: "8", spec: "63" };
  assert.equal(parseLeaderboardQuery(params).classId, undefined);
  assert.equal(parseLeaderboardQuery(params).specId, undefined);
  assert.equal(parseLeaderboardQuery(params, 63).specId, 63);
  assert.equal(parseLeaderboardQuery({ role: "tank", class: "1", spec: "73" }).specId, 73);
  assert.equal(parseLeaderboardQuery({ class: "8", spec: "73" }).specId, undefined);
});

test("links to a fixed specialization retain each season stats region", () => {
  for (const region of ["eu", "us", "kr", "tw"] as const) {
    const search = leaderboardSearch({ region });
    const parsed = parseLeaderboardQuery(Object.fromEntries(new URLSearchParams(search)), 261);
    assert.equal(parsed.region, region);
    assert.equal(parsed.specId, 261);
    assert.equal(search, region === "eu" ? "" : `?region=${region}`);
  }
});
