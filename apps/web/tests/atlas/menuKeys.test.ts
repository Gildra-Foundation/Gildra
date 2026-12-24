import assert from "node:assert/strict";
import test from "node:test";
import { nextStop, plainClick } from "../../components/platform/navigation/barMode.ts";

test("arrows walk a menu and meet at its ends", () => {
  assert.deepEqual(["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].map((key) => nextStop(key, 1, 4)), [2, 2, 0, 0]);
  assert.equal(nextStop("ArrowDown", 3, 4), 0);
  assert.equal(nextStop("ArrowUp", 0, 4), 3);
  assert.deepEqual([nextStop("Home", 2, 4), nextStop("End", 2, 4)], [0, 3]);
});

test("a click for another tab is left to the browser", () => {
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
  const plain = (change = {}) => plainClick({ ...click, ...change } as Parameters<typeof plainClick>[0]);
  assert.equal(plain(), true);
  for (const change of [{ button: 1 }, { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }]) assert.equal(plain(change), false);
});
