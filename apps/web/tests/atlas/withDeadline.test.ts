import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { withDeadline } from "../../lib/withDeadline.ts";

test("a shared read that never answers fails when its time is up", async () => {
  await assert.rejects(withDeadline(new Promise(() => {}), 20, "Snapshot"), /Snapshot did not answer in 20 ms/);
});

test("an answer or an error in time passes through", async () => {
  assert.equal(await withDeadline(Promise.resolve(7), 1000, "Snapshot"), 7);
  await assert.rejects(withDeadline(Promise.reject(new Error("503")), 1000, "Snapshot"), /503/);
});

test("the talent snapshot every talent page shares has a deadline and skips Next's cache lock", () => {
  const source = readFileSync(new URL("../../lib/talentRaidbotsSnapshot.ts", import.meta.url), "utf8");
  const start = source.indexOf("function getRaidbotsTalentSnapshot");
  const body = source.slice(start, source.indexOf("\n}\n", start));
  assert.match(body, /withDeadline\(read, \d+_000/);
  assert.doesNotMatch(body, /force-cache/);
});
