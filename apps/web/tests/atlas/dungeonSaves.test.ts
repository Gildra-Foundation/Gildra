import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRole, parseRun, parseStars, roleText } from "../../components/wow/shared/dungeons/dungeonSaves.ts";

test("a saved run is read as it was written, anything else as a fresh one", () => {
  assert.deepEqual(parseRun('{"done":[1,3],"started":5}'), { done: [1, 3], started: 5 });
  for (const raw of [null, "", "{", "null", "[1]", '{"done":["1"]}', '{"done":[1.5]}']) assert.deepEqual(parseRun(raw), { done: [] });
  assert.equal(parseRun(null), parseRun("{"), "the same object, so a store subscriber does not loop");
});

test("stars are a list of addresses", () => {
  assert.deepEqual(parseStars('["hall","deadmines"]'), ["hall", "deadmines"]);
  for (const raw of [null, "{", "{}", "[1]"]) assert.deepEqual(parseStars(raw), []);
});

test("a party role survives the round trip, an unknown one is everyone", () => {
  for (const role of ["all", "tank", "healer", "dps"]) assert.equal(parseRole(roleText(role)), role);
  assert.equal(roleText("tank"), "[1]");
  assert.equal(roleText("bard"), "[0]");
  for (const raw of [null, "{", "[]", "[9]", '["tank"]']) assert.equal(parseRole(raw), "all");
});
