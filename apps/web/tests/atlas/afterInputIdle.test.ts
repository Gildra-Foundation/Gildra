import assert from "node:assert/strict";
import { test } from "node:test";
import { afterInputIdle } from "../../lib/client/afterInputIdle.ts";

test("typing withdraws queued idle work, cleanup cancels it, and continuous edits have a deadline", t => {
  const events = new EventTarget();
  let time = 0;
  let delay = 0;
  let timer: (() => void) | undefined;
  let idle: (() => void) | undefined;
  let runs = 0;
  t.mock.method(performance, "now", () => time);
  Object.assign(globalThis, {
    document: events,
    window: {
      setTimeout(fn: () => void, ms: number) { delay = ms; timer = fn; return 1; },
      clearTimeout() { timer = undefined; },
      requestIdleCallback(fn: () => void) { idle = fn; return 2; },
      cancelIdleCallback() { idle = undefined; },
    },
  });
  t.after(() => {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });
  const cancel = afterInputIdle(() => runs++, 1500);
  assert.equal(delay, 1500);
  timer!();
  assert.ok(idle);
  events.dispatchEvent(new Event("input"));
  assert.equal(idle, undefined);
  cancel();
  assert.equal(timer, undefined);
  afterInputIdle(() => runs++, 1500);
  time = 11900;
  events.dispatchEvent(new Event("focusin"));
  assert.equal(delay, 100);
  time = 12000;
  timer!();
  assert.equal(runs, 1);
  events.dispatchEvent(new Event("input"));
  assert.equal(timer, undefined);
});
