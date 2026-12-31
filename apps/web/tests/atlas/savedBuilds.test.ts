import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { activeBuildKey, copyBuildName, libraryKey, openBuildLibrary, parseBuildLibrary, withBuild } from "../../components/talents/savedBuilds.ts";
import { readStored } from "../../lib/client/stored.ts";

const kept = new Map<string, string>();
const storage = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) };
Object.assign(globalThis, { window: { localStorage: storage, sessionStorage: storage } });
beforeEach(() => kept.clear());

const build = (id: string) => ({ id, name: `Build ${id}`, loadout: `code-${id}`, savedAt: "2026-12-01T00:00:00.000Z", buildVersion: "12.1" });

test("a broken library or a broken entry never reaches the page", () => {
  assert.deepEqual(parseBuildLibrary(null), []);
  assert.deepEqual(parseBuildLibrary("{oops"), []);
  assert.deepEqual(parseBuildLibrary(JSON.stringify([build("a"), null, { id: "b" }])), [build("a")]);
  assert.equal(parseBuildLibrary(JSON.stringify(Array.from({ length: 30 }, (_, index) => build(String(index))))).length, 24);
});

test("the build an earlier version saved moves into the library of Fury warriors once", () => {
  kept.set("gildra:talents:saved-build:v1", JSON.stringify({ name: "  Old one ", loadout: "code" }));
  assert.deepEqual(openBuildLibrary("arms-warrior", "Arms"), []);
  const [moved] = openBuildLibrary("fury-warrior", "Fury");
  assert.deepEqual([moved.name, moved.loadout, moved.buildVersion], ["Old one", "code", "legacy"]);
  assert.equal(readStored(activeBuildKey("fury-warrior")), moved.id);
  assert.deepEqual(openBuildLibrary("fury-warrior", "Fury"), [moved]);
  kept.set(libraryKey("fury-warrior"), "[]");
  assert.deepEqual(openBuildLibrary("fury-warrior", "Fury"), []);
});

test("saving replaces the opened build and puts it first; a copy is a new one", () => {
  const own = { name: "Raid", loadout: "new", buildVersion: "12.1" };
  const replaced = withBuild([build("a"), build("b")], "arms-warrior", "b", own);
  assert.deepEqual(replaced.builds.map((item) => [item.id, item.loadout]), [["b", "new"], ["a", "code-a"]]);
  const added = withBuild([build("a")], "arms-warrior", null, { ...own, name: "x".repeat(60) });
  assert.equal(added.builds.length, 2);
  assert.notEqual(added.saved.id, "a");
  assert.equal(added.saved.name.length, 48);
});

test("a full-length name keeps a distinct label for each copy", () => {
  for (const suffix of [" (copy)", " — копия"]) {
    const name = "X".repeat(48);
    const first = copyBuildName([], name, suffix);
    const second = copyBuildName([{ ...build("a"), name: first }], name, suffix);
    assert.equal(first.length, 48);
    assert.equal(second.length, 48);
    assert.ok(first.endsWith(suffix));
    assert.ok(second.endsWith(suffix + " 2"));
  }
});
