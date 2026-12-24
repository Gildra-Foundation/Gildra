import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { firstState, type AuctionGearState, type SearchResult, type StartRequest } from "../../components/wow/audit/auctionGearJob.ts";
import { openOwnedCalculation, restoreAuctionGear } from "../../components/wow/audit/auctionGearRestore.ts";
import { runAuctionGear } from "../../components/wow/audit/auctionGearRun.ts";
import { AuctionGearSession } from "../../components/wow/audit/auctionGearSession.ts";
import { readAuctionClientCache } from "../../lib/wow/auctionGearClient.ts";
import type { AuctionGearRunPolicy } from "../../lib/wow/auctionGearRunPolicy.ts";

type Answer = { status?: number; body: unknown };
type Service = (method: string, query: URLSearchParams, body: Record<string, unknown>) => Answer | undefined;

const kept = new Map<string, string>();
const storage = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value); }, removeItem: (key: string) => { kept.delete(key); } };
Object.assign(globalThis, { window: { sessionStorage: storage, localStorage: storage } });

const scope = { characterSlug: "eu--realm--someone", locale: "en" } as const;
const request = { action: "search", ...scope, budgetGold: "10000", selectedSlots: ["WRIST"], scenario: "single-target", objective: "dps", enhancementMode: "equipment" } as StartRequest;
const market = () => ({ realm: "Realm", updatedAt: new Date().toISOString() });
const search = (patch = {}) => ({ kind: "search", searchId: "search-1", items: [], searchComplete: true, pendingItems: 0, budgetCopper: 100_000_000, selectedSlots: ["WRIST"],
  scenario: "single-target", objective: "dps", enhancementMode: "equipment", market: market(), ...patch }) as unknown as SearchResult;
const recovery = (patch = {}) => ({ kind: "recovery", search: search(), assembly: null, excludedOptionIds: [], excludedVariantKeys: [], activeJob: null, needsRefresh: true, ...patch });
const owned: Parameters<typeof openOwnedCalculation>[1] = { activeJob: { id: "job-9", status: "running", mode: "search", searchId: "search-1", scope },
  formIntent: { ...scope, budgetGold: "10000", scenario: "single-target", objective: "dps", selectedSlots: ["WRIST"], enhancementMode: "equipment" } };
const settled = async (ready: () => boolean) => {
  for (let turn = 0; turn < 400 && !ready(); turn++) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.ok(ready(), "the session did not settle");
};

let calls: string[];
let answer: Service;

function open() {
  let state: AuctionGearState = firstState();
  const session = new AuctionGearSession(scope, "snapshot-1", "fury-warrior", (patch) => { state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) }; });
  return { session, unmount: session.mount(), state: () => state, saved: () => readAuctionClientCache(session.cacheKey) };
}

beforeEach(() => {
  kept.clear();
  calls = [];
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input), "http://site"), method = init.method ?? "GET";
    calls.push(`${method} ${[...url.searchParams.keys()].join(",")}`);
    const found = answer(method, url.searchParams, init.body ? JSON.parse(String(init.body)) as Record<string, unknown> : {});
    if (!found) throw new TypeError("offline");
    return new Response(JSON.stringify(found.body), { status: found.status ?? 200 });
  };
});

describe("auction search session", () => {
  it("follows a started search to its result and forgets the job", async () => {
    answer = (method) => ({ body: { id: "job-1", status: method === "POST" ? "queued" : "completed", result: method === "POST" ? null : search() } });
    const page = open();
    await runAuctionGear(page.session, request, "search");
    assert.equal(page.state().transport?.status, "completed");
    assert.equal(page.state().search?.searchId, "search-1");
    assert.equal(page.state().marketStale, false);
    assert.deepEqual(calls, ["POST ", "GET id,characterSlug,locale"]);
    const { searchId, jobId, clientRequestId, formIntent } = page.saved()!;
    assert.deepEqual([searchId, jobId, clientRequestId, formIntent?.budgetGold], ["search-1", undefined, undefined, "10000"]);
    assert.equal(page.session.active, null);
  });

  it("offers a calculation started elsewhere instead of joining it", async () => {
    answer = () => ({ status: 409, body: { error: "plan_already_running", activeJob: { id: "job-9", status: "running", mode: "search", scope } } });
    const page = open();
    await runAuctionGear(page.session, request, "search");
    assert.equal(page.state().discovered?.activeJob?.id, "job-9");
    assert.equal(page.state().transport, null);
    assert.deepEqual(calls, ["POST "]);
  });

  it("keeps the request of an unanswered start and finds its job after a reload", async () => {
    answer = () => undefined;
    const before = open();
    await runAuctionGear(before.session, request, "search");
    assert.equal(before.state().transport?.error, "plan_connection_interrupted");
    assert.equal(before.state().hasRecovery, true);
    const nonce = before.saved()?.clientRequestId;
    assert.ok(nonce);

    answer = (_method, query) => query.get("clientRequestId") === nonce || query.get("id") === "job-1" ? { body: { id: "job-1", mode: "search", status: "completed", result: search() } } : undefined;
    const after = open();
    restoreAuctionGear(after.session);
    await settled(() => after.state().transport?.status === "completed");
    assert.equal(after.state().budget, "10000");
    assert.equal(after.state().hasRecovery, false);
    // Read back, not checked again: its prices must not look fresh.
    assert.equal(after.state().marketStale, true);
  });

  it("shows the code of a refused start and lets the next one through", async () => {
    answer = () => ({ status: 503, body: { error: "plan_queue_full" } });
    const page = open();
    await runAuctionGear(page.session, request, "search");
    assert.deepEqual([page.state().transport?.status, page.state().transport?.error, page.state().hasRecovery], ["failed", "plan_queue_full", false]);
    assert.equal(page.saved(), null);
  });

  it("restores a saved search with the exclusions of this tab", async () => {
    const page = open();
    page.session.remember({ searchId: "search-1", excludedOptionIds: ["lot-1"], orchestration: { kind: "quick", phase: "done", startedAt: 1, searchTurns: 1, assemblyTurns: 0 } satisfies AuctionGearRunPolicy });
    answer = () => ({ body: recovery({ assembly: { kind: "assembly", searchId: "search-1" } }) });
    restoreAuctionGear(page.session);
    await settled(() => page.state().transport?.status === "completed");
    assert.deepEqual([...page.state().excluded], ["lot-1"]);
    // The saved loadout was built for other exclusions.
    assert.equal(page.state().assembly, null);
    assert.deepEqual([page.state().search?.searchId, page.state().marketStale, page.state().initializing], ["search-1", true, false]);
  });

  it("tells that a saved search has expired", async () => {
    const page = open();
    page.session.remember({ searchId: "search-1" });
    answer = () => ({ status: 404, body: { error: "search_expired" } });
    restoreAuctionGear(page.session);
    await settled(() => page.state().transport?.status === "failed");
    assert.equal(page.state().transport?.error, "recovery_expired");
    assert.equal(page.saved(), null);
  });

  it("opens a found calculation whose first result is not there yet", async () => {
    const page = open();
    answer = (_method, query) => query.has("searchId") ? { status: 404, body: { error: "search_not_found" } } : { body: { id: "job-9", status: "completed", result: search() } };
    await openOwnedCalculation(page.session, owned);
    assert.equal(page.state().transport?.status, "completed");
    assert.equal(page.state().search?.searchId, "search-1");
  });

  it("does not follow a found calculation without its exclusions when the server answers nothing", async () => {
    const page = open();
    answer = () => ({ body: null });
    await openOwnedCalculation(page.session, owned);
    assert.deepEqual([page.state().transport?.status, page.state().transport?.error], ["failed", "invalid_plan_result"]);
    assert.deepEqual([calls.length, page.saved()], [1, null]);
  });

  it("holds an unconfirmed cancellation until the server acknowledges it", async () => {
    const page = open();
    page.session.remember({ jobId: "job-1", searchId: "search-1" });
    answer = () => ({ status: 500, body: {} });
    assert.equal(await page.session.cancel(), false);
    assert.deepEqual([page.state().cancellation, page.state().transport?.error], ["failed", "plan_cancellation_unconfirmed"]);
    assert.deepEqual([page.saved()?.jobId, page.saved()?.cancellationRequested], ["job-1", true]);

    answer = () => ({ body: {} });
    assert.equal(await page.session.cancel(), true);
    assert.deepEqual([page.state().cancellation, page.state().transport?.status], [null, "cancelled"]);
    assert.deepEqual([page.saved()?.jobId, page.saved()?.searchId, page.saved()?.cancellationRequested], [undefined, "search-1", undefined]);
  });

  it("cancels the watched job, but not full work, when the page goes away", async () => {
    for (const [runMode, expected] of [[undefined, ["DELETE id"]], ["full", []]] as const) {
      const page = open();
      answer = () => ({ body: { id: "job-1", status: "running", runMode, result: null, progress: null } });
      const stop = restoreAuctionGear(page.session);
      page.session.remember({ jobId: "job-1", runMode });
      const run = runAuctionGear(page.session, { action: "poll", id: "job-1", observedActive: true }, "search");
      await settled(() => page.state().transport?.status === "running");
      calls = [];
      stop(); page.unmount();
      await run;
      assert.deepEqual(calls.filter((call) => call.startsWith("DELETE")), expected);
      kept.clear();
    }
  });
});
