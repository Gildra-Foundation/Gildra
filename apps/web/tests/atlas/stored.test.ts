import assert from "node:assert/strict";
import test from "node:test";

class Area {
  values = new Map<string, string>();
  full = false;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { if (this.full) throw new Error("QuotaExceededError"); this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
const local = new Area();
const page = Object.assign(new EventTarget(), { localStorage: local, sessionStorage: new Area() });
Object.assign(globalThis, { window: page });
const { readStored, readStoredJson, subscribeStored, writeStored, writeStoredJson } = await import("../../lib/client/stored.ts");

test("a value is kept, read back and removed; the two areas are apart", () => {
  assert.equal(writeStoredJson("a", { x: 1 }), true);
  assert.deepEqual(readStoredJson("a"), { x: 1 });
  assert.equal(readStored("a", "session"), null);
  writeStored("a", null);
  assert.equal(readStoredJson("a"), null);
  local.values.set("a", "{broken");
  assert.equal(readStoredJson("a"), null);
});

test("a refused value works until the page closes", () => {
  writeStored("b", "old");
  local.full = true;
  assert.equal(writeStored("b", "new"), false);
  assert.equal(readStored("b"), "new");
  local.full = false;
  assert.equal(writeStored("b", "newer"), true);
  assert.equal(local.getItem("b"), "newer");
});

test("readers of a key hear a change here and in another tab", () => {
  let heard = 0;
  const stop = subscribeStored("c", () => { heard += 1; });
  writeStored("c", "1");
  writeStored("other", "1");
  assert.equal(heard, 1);
  local.full = true;
  writeStored("c", "2");
  local.full = false;
  local.values.set("c", "3");
  page.dispatchEvent(Object.assign(new Event("storage"), { key: "c", storageArea: local }));
  assert.equal(readStored("c"), "3");
  assert.equal(heard, 3);
  stop();
  writeStored("c", "4");
  assert.equal(heard, 3);
});
