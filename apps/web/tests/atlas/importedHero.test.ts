import assert from "node:assert/strict";
import test from "node:test";
import { importedPlayer, importedRace, type Hero } from "../../lib/arcana/model.ts";

test("the player of a WoWSims export is found in both of its shapes", () => {
  const hero = (profile: unknown) => ({ profile }) as unknown as Hero;
  assert.deepEqual(importedPlayer(hero({ raid: { parties: [{ players: [{ a: 1 }] }] }, player: { a: 2 } })), { a: 1 });
  assert.deepEqual(importedPlayer(hero({ player: { a: 2 } })), { a: 2 });
  assert.equal(importedPlayer(hero(undefined)), undefined);
});

test("a race comes as a number from one or as a name", () => {
  assert.deepEqual([1, 8, "RaceDwarf", "Undead", "RacePanda", undefined].map(importedRace), [0, 7, 0, 7, -1, -1]);
});
