import assert from "node:assert/strict";
import test from "node:test";
import { lastGoodJson } from "../../lib/api/lastGood.ts";

const fails = (status?: number) => async (): Promise<string> => { throw Object.assign(new Error("failed"), status ? { status } : {}); };

test("a timeout or a 503 shows the last answer, a copy each time", async () => {
  assert.deepEqual(await lastGoodJson("/a", async () => '{"rows":[1]}'), { rows: [1] });
  const kept = await lastGoodJson<{ rows: number[] }>("/a", fails());
  kept.rows.push(2);
  assert.deepEqual(await lastGoodJson("/a", fails(503)), { rows: [1] });
});

test("a refusal, an unknown read and an old answer still fail", async () => {
  await lastGoodJson("/b", async () => "1", () => 0);
  await assert.rejects(lastGoodJson("/b", fails(404), () => 1));
  assert.equal(await lastGoodJson("/b", fails(429), () => 1), 1);
  await assert.rejects(lastGoodJson("/b", fails(), () => 7 * 3_600_000));
  await assert.rejects(lastGoodJson("/never", fails()));
});

test("an answer that is not JSON does not replace the last one", async () => {
  await lastGoodJson("/c", async () => "3");
  assert.equal(await lastGoodJson("/c", async () => "<html>"), 3);
});

test("the store stays small", async () => {
  await lastGoodJson("/first", async () => "1");
  for (let index = 0; index < 100; index++) await lastGoodJson(`/n${index}`, async () => "1");
  await assert.rejects(lastGoodJson("/first", fails()));
});
