import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { cachedJson, cachedNow, isCancelled, requestJson, RequestError } from "../../lib/client/request.ts";

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });
const answer = (body: string, status = 200) => { globalThis.fetch = async () => new Response(status === 204 ? null : body, { status }); };
const hang = () => {
  globalThis.fetch = (_url, init) => new Promise((_resolve, reject) => {
    const stop = () => reject(new DOMException("Aborted", "AbortError"));
    if (init?.signal?.aborted) stop();
    init?.signal?.addEventListener("abort", stop);
  });
};
const error = async (work: Promise<unknown>) => { try { await work; } catch (reason) { return reason as RequestError; } throw new Error("did not fail"); };

test("a body goes as a JSON POST and the answer comes parsed", async () => {
  let sent: RequestInit | undefined;
  globalThis.fetch = async (_url, init) => { sent = init; return new Response('{"id":7}'); };
  assert.deepEqual(await requestJson("/a", { body: { x: 1 }, headers: { "X-A": "1" } }), { id: 7 });
  assert.equal(sent?.method, "POST");
  assert.equal(sent?.body, '{"x":1}');
  assert.deepEqual(sent?.headers, { "Content-Type": "application/json", "X-A": "1" });
  answer("", 204);
  assert.equal(await requestJson("/a", { method: "DELETE" }), undefined);
});

test("a refusal carries the server's code, sentence and status", async () => {
  answer('{"code":"busy","detail":"Try later"}', 503);
  const busy = await error(requestJson("/a"));
  assert.deepEqual([busy.code, busy.detail, busy.status, busy.message], ["busy", "Try later", 503, "Try later"]);
  answer('{"error":"no_items"}', 422);
  assert.equal((await error(requestJson("/a"))).code, "no_items");
  answer("<html>", 502);
  assert.equal((await error(requestJson("/a"))).code, "http_502");
  answer("<html>");
  assert.equal((await error(requestJson("/a"))).code, "bad_answer");
});

test("a deadline, a lost network and a cancel are told apart", async () => {
  hang();
  assert.equal((await error(requestJson("/a", { timeoutMs: 5 }))).code, "timeout");
  const controller = new AbortController();
  const cancelled = error(requestJson("/a", { signal: controller.signal }));
  controller.abort();
  assert.equal(isCancelled(await cancelled), true);
  assert.equal(isCancelled(await error(requestJson("/a", { signal: AbortSignal.abort() }))), true);
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  assert.equal((await error(requestJson("/a"))).code, "network");
});

test("a shared answer is asked for once, a failure is asked for again", async () => {
  let asked = 0;
  globalThis.fetch = async () => { asked += 1; return new Response(asked === 1 ? "" : "[1]", { status: asked === 1 ? 500 : 200 }); };
  await error(cachedJson("/shared"));
  assert.equal(cachedNow("/shared"), undefined);
  assert.deepEqual(await Promise.all([cachedJson("/shared"), cachedJson("/shared")]), [[1], [1]]);
  assert.equal(asked, 2);
  assert.deepEqual(cachedNow("/shared"), [1]);
  await cachedJson("/shared", 0);
  assert.equal(asked, 3);
});
