import test from "node:test";
import assert from "node:assert/strict";
import { publicMythicSnapshot } from "../../lib/games/wow/publicMythicSnapshot.ts";

test("only missing staging routes read a public snapshot without credentials", async t => {
  const prior = process.env.GILDRA_STAGING;
  let mime = "text/plain; charset=utf-8";
  const requests = t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    if (url.startsWith("https://wowarcana.com/api/")) {
      assert.equal(init?.credentials,"omit");
      assert.equal(init?.redirect,"error");
      return Response.json({ entries: [] });
    }
    return new Response("",{status:404,headers:{"content-type":mime}});
  });
  const read = () => publicMythicSnapshot("leaderboard?spec=63&region=eu&limit=100","test","board");
  try {
    process.env.GILDRA_STAGING = "0";
    await assert.rejects(read,/404/);
    process.env.GILDRA_STAGING = "1";
    assert.deepEqual(await read(),{entries:[]});
    mime = "application/problem+json";
    await assert.rejects(read,/404/);
    assert.equal(requests.mock.callCount(),4);
  } finally {
    if (prior === undefined) delete process.env.GILDRA_STAGING;
    else process.env.GILDRA_STAGING = prior;
  }
});
