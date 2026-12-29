import { test } from "node:test";
import assert from "node:assert/strict";
import { plainGuideClick } from "../../components/wow/raid/raidGuideState.ts";

test("raid pins dismiss the enlarged map only for navigation in the current tab", () => {
  const tap = { button: 0, defaultPrevented: false, altKey: false, shiftKey: false, ctrlKey: false, metaKey: false };
  assert.ok(plainGuideClick(tap));
  for (const change of [{ button: 1 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { defaultPrevented: true }]) {
    assert.equal(plainGuideClick({ ...tap, ...change }), false);
  }
});
