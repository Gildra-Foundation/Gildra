import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { editSavedRotation } from "../../components/platform/rotation/editSavedRotation.ts";
import { compactDps } from "../../components/platform/rotation/compactDps.ts";
import { encodeShareTag, readShareTag } from "../../components/platform/rotation/rotationShareTag.ts";
import { requestSimulation, simulationProblem } from "../../components/platform/rotation/simulationRequest.ts";
import { RequestError } from "../../lib/client/request.ts";

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

const payload = { spec: "fire-mage", name: "Мой порядок", scenario: "single-target" as const, targetCount: 2, rules: ["a", "b"], sequence: ["b", "a", "a"] };

test("a shared rotation is read back, and only by its own specialization", () => {
  const tag = encodeShareTag(payload);
  assert.match(tag, /^GLD1\.[\w-]+$/);
  assert.deepEqual(readShareTag(` ${tag} `, "fire-mage", ["a", "b"]), { v: 1, ...payload });
  assert.equal(readShareTag(tag, "frost-mage", ["a", "b"]), null);
  assert.equal(readShareTag(tag, "fire-mage", ["a"]), null);
  assert.equal(readShareTag(encodeShareTag({ ...payload, targetCount: 9 }), "fire-mage", ["a", "b"]), null);
  for (const broken of ["", "GLD1.", "GLD1.%%%", `GLD1.${btoa("null")}`, `GLD1.${btoa('{"v":1,"spec":"fire-mage"}')}`]) assert.equal(readShareTag(broken, "fire-mage", ["a", "b"]), null);
});

test("a failed simulation says why", () => {
  const why = (code: string, status: number, detail = "") => simulationProblem(new RequestError(code, status, detail));
  assert.equal(why("unsupported_combat_model", 422), "healer");
  assert.equal(why("rate_limited", 429), "limit");
  assert.equal(why("http_503", 503, "Engine is busy"), "busy");
  assert.equal(why("http_503", 503), "unavailable");
  assert.equal(why("network", 0), "network");
  assert.equal(why("http_500", 500), "failed");
  assert.equal(simulationProblem(new Error("x")), "failed");
});

test("a busy engine is asked again, a refusal is not", async () => {
  let asked = 0;
  globalThis.fetch = async () => { asked += 1; return asked === 1 ? new Response("{}", { status: 503 }) : new Response('{"dps":1}'); };
  assert.deepEqual(await requestSimulation({}, 2), { dps: 1 });
  assert.equal(asked, 2);
  globalThis.fetch = async () => { asked += 1; return new Response("{}", { status: 422 }); };
  await assert.rejects(requestSimulation({}, 4));
  assert.equal(asked, 3);
});

test("damage is shortened", () => {
  assert.deepEqual([1_234_567, 45_600].map(compactDps), ["1.23M", "46K"]);
});

test("renaming preserves measured DPS, but reordering or removing actions invalidates it", () => {
  const saved = {
    ...payload, id: "local", buildId: "ref", buildName: "Fire", dps: 58000, engine: "simc",
    sequenceSource: "simulation-trace" as const, verified: true, verificationDelta: 52, createdAt: 1, updatedAt: 2,
  };
  const renamed = editSavedRotation(saved, " New ", [...saved.sequence], 3);
  assert.equal(renamed.name, "New");
  assert.equal(renamed.dps, saved.dps);
  assert.equal(renamed.sequenceSource, "simulation-trace");
  for (const sequence of [["a", "a", "b"], ["b", "a"], ["b", "a", "a", "b"]]) {
    const edited = editSavedRotation(saved, saved.name, sequence, 4);
    assert.deepEqual(edited.sequence, sequence);
    assert.equal(edited.dps, 0);
    assert.equal(edited.engine, "not-simulated");
    assert.equal(edited.verified, undefined);
    assert.equal(edited.verificationDelta, undefined);
  }
});
