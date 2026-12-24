import { requestJson, RequestError } from "@/lib/client/request";
import { AuctionClientError, auctionClientDelay, auctionClientJobUrl, clearAcknowledgedAuctionClientCache, fetchAuctionClientResult, fetchAuctionClientUpdate, forgetAuctionClientJob,
  forgetAuctionClientRequest, hasPendingAuctionClientJob, parseAuctionClientActiveRecovery, parseAuctionClientFormIntent, parseAuctionClientRecentRecovery, releasePriorAuctionClientJob,
  rememberAuctionClientJob, rememberAuctionClientRequest, removeAuctionClientJob, waitForAuctionClientRetirement } from "@/lib/wow/auctionGearClient";
import { auctionGearVariantSelectionKey } from "@/lib/wow/auctionGearExclusions";
import { auctionGearPricesAreFresh } from "@/lib/wow/auctionGearFreshness";
import { auctionGearResultMatchesIntent } from "@/lib/wow/auctionGearResult";
import { advanceAuctionGearRunPolicy, createAuctionGearRunPolicy } from "@/lib/wow/auctionGearRunPolicy";
import { parseAuctionGearSlots } from "@/lib/wow/auctionGearSelection";
import { encodeAuctionGearSelectionTransport } from "@/lib/wow/auctionGearSelectionTransport";
import { checkpointUrl, jobIsActive, latestUrl, plansUrl, sameExclusions, stalePrices,
  type ActiveRequest, type AssemblyResult, type Mode, type PlannerJob, type Recovery, type RequestBody, type SearchResult, type StartRequest, type Transport } from "./auctionGearJob";
import type { AuctionGearSession } from "./auctionGearSession";

type Selection = { excludedOptionIds: string[]; excludedVariantKeys: string[] };
type Owner = { profileKey: string; jobId?: string; clientRequestId?: string };

/** Forgets the handles of a job this page no longer watches, once the server let it go. */
async function retireJob(session: AuctionGearSession, id: string, owner: Owner, isCurrent: () => boolean) {
  const removed = await removeAuctionClientJob(id);
  const acknowledged = Boolean(removed?.ok || removed?.status === 404);
  if (!isCurrent() && acknowledged) {
    if (owner.clientRequestId) forgetAuctionClientRequest(owner.clientRequestId);
    clearAcknowledgedAuctionClientCache(session.cacheKey, owner);
  }
  return acknowledged;
}

/** Runs a search or an assembly to its end, turn after turn, and keeps the page and the saved handles in step. */
export async function runAuctionGear(session: AuctionGearSession, initial: RequestBody, mode: Mode) {
  const { scope, show } = session;
  if (!session.owner()() || session.active || session.cache?.cancellationRequested) return;
  const inheritedPolicy = Boolean(session.cache?.orchestration);
  if (!inheritedPolicy) session.remember({ orchestration: createAuctionGearRunPolicy(session.cache?.formIntent?.enhancementMode === "enhanced" ? "full" : "quick", mode) });
  const ownsScope = session.owner();
  let finish!: () => void;
  const background = initial.action === "poll" ? session.cache?.runMode === "full" : session.cache?.orchestration?.kind === "full";
  const request: ActiveRequest = { mode, background, controller: new AbortController(), observedActive: initial.action === "poll" && initial.observedActive === true,
    done: new Promise(resolve => { finish = resolve; }), finish: () => finish() };
  const { signal } = request.controller;
  const isCurrent = () => ownsScope() && session.active === request && !signal.aborted;
  const tell = (status: Transport["status"], error: string | null = null) => show({ transport: { mode: request.mode, status, progress: null, error } });
  /** The same, with the progress already on screen. */
  const wait = (status: Transport["status"], error: string) => show(state => ({ transport: { mode: request.mode, status, progress: state.transport?.progress ?? null, error } }));
  const onReconnect = () => { if (isCurrent()) wait("running", "plan_reconnecting"); };
  const owner = (): Owner => ({ profileKey: session.snapshotKey, jobId: session.cache?.jobId, clientRequestId: session.cache?.clientRequestId });
  const read = <T>(url: string) => fetchAuctionClientResult<T>(url, signal, onReconnect);

  const cleanup = waitForAuctionClientRetirement();
  session.active = request;
  // Keep useful measured facts while making previous market prices explicitly stale.
  show({ ...stalePrices, retryJob: null, hasRecovery: false });
  tell("starting");
  let body: RequestBody = background && initial.action !== "poll" ? { ...initial, runMode: "full" } : initial;
  const selected = initial.action === "assemble" ? initial : session.cache;
  let selection: Selection = { excludedOptionIds: [...(selected?.excludedOptionIds ?? [])], excludedVariantKeys: [...(selected?.excludedVariantKeys ?? [])] };
  let posted = owner();

  /** Starts a job, or joins the one that already owns this search. Nothing when there is no job to follow. */
  async function start(body: StartRequest): Promise<PlannerJob | undefined> {
    request.id = undefined;
    for (;;) {
      // Recovery can observe the server job before this POST's 202 reaches us.
      const clientRequestId = body.clientRequestId ?? crypto.randomUUID();
      session.remember({ mode: request.mode, runMode: body.runMode, clientRequestId });
      rememberAuctionClientRequest(scope, clientRequestId);
      posted = owner();
      let refused: unknown;
      try {
        // Not tied to `signal`: the created ID must arrive even after cancellation or unmount.
        const job = await requestJson<PlannerJob | undefined>(plansUrl, { body: encodeAuctionGearSelectionTransport({ ...body, clientRequestId }), timeoutMs: 30_000 });
        if (!job) throw new RequestError("bad_answer");
        return job;
      } catch (reason) {
        // Without an answer the job may exist: its request stays recoverable.
        if (!(reason instanceof RequestError) || reason.body == null) throw reason;
        refused = reason.body;
        // An old error response must not clear a replacement request's saved intent.
        if (!isCurrent()) return;
        forgetAuctionClientRequest(clientRequestId);
        session.remember({ clientRequestId: undefined });
        const { error } = reason.body as { error?: string };
        // This response confirms that no job was admitted. Keep the same
        // calculation alive, but use a new request identity after the quota resets.
        if (reason.status === 429 && error === "plan_rate_limited" && body.action === "assemble") {
          body = { ...body, clientRequestId: undefined };
          wait("starting", "plan_waiting_for_quota");
          await auctionClientDelay(60_000, signal);
          if (!isCurrent()) return;
          continue;
        }
        if (error !== "plan_already_running") throw new Error(error ?? "auction_plan_unavailable");
      }
      // A previous unknown POST can already own this search. Recover it
      // before offering another expensive action.
      if (body.action === "search") {
        // A new tab has no browser handle. Offer an explicit owner-checked
        // recovery choice; neither discovery nor this 409 resumes the job.
        show({ ownerLookupFailed: true });
        const found = parseAuctionClientActiveRecovery("activeJob" in (refused as object) ? refused : await read(`${plansUrl}?active=1`));
        if (!found.activeJob) throw new Error("plan_not_found");
        if (isCurrent()) show({ discovered: found, ownerLookupFailed: false, transport: null });
        return;
      }
      const recovered = await read<Recovery>(checkpointUrl(body.searchId, scope));
      if (!recovered.activeJob || body.action === "assemble" && !sameExclusions(body, recovered)) throw new Error("plan_already_running");
      request.mode = recovered.activeJob.mode ?? request.mode;
      if (request.mode === "assembly") {
        selection = { excludedOptionIds: [...recovered.excludedOptionIds], excludedVariantKeys: [...(recovered.excludedVariantKeys ?? [])] };
        session.remember(selection);
        show({ excluded: new Set(selection.excludedOptionIds), excludedVariantKeys: new Set(selection.excludedVariantKeys) });
      }
      return recovered.activeJob;
    }
  }

  /** Watches one job until it ends. Its result, or nothing when there is no more to do. */
  async function follow(payload: PlannerJob) {
    request.background = payload.runMode === "full";
    session.remember({ jobId: payload.id, mode: request.mode, runMode: payload.runMode });
    rememberAuctionClientJob(scope, payload.id);
    // Reattaching an already completed job is recovery, not a new market
    // check. An observed active job may publish newly verified facts later.
    request.observedActive = body.action !== "poll" || body.observedActive === true || jobIsActive(payload);
    const recoveredCompleted = body.action === "poll" && payload.status === "completed" && !request.observedActive;
    let publishedSearchId = body.action === "resume" || body.action === "assemble" ? body.searchId : body.action === "poll" ? session.cache?.searchId : undefined;
    const acceptedIntent = session.cache?.formIntent;
    const verifySpecialization = async () => {
      if (session.unverifiedJobId !== payload.id || !payload.result) return;
      const found = parseAuctionClientRecentRecovery(await read(latestUrl(scope)), scope);
      if (!found || found.job.id !== payload.id || found.specializationSlug !== session.specializationSlug) throw new Error("recovery_profile_mismatch");
      session.unverifiedJobId = null;
    };
    const publish = (result: SearchResult | AssemblyResult, pricesStale: boolean) => {
      if (payload.runMode === "full") request.mode = result.kind;
      if (!isCurrent() || payload.id !== request.id || (result.kind !== request.mode && !(request.mode === "assembly" && result.kind === "search")) ||
          (publishedSearchId && result.searchId !== publishedSearchId) ||
          (acceptedIntent && !auctionGearResultMatchesIntent(acceptedIntent, result))) throw new Error("invalid_plan_result");
      publishedSearchId = result.searchId;
      if (result.kind === "search") { show({ search: result, marketStale: pricesStale }); return; }
      show({ assembly: result, assemblyStale: pricesStale });
      if (!result.updatedSearch) return;
      if (result.updatedSearch.searchId !== result.searchId) throw new Error("invalid_plan_result");
      const { market, profileFingerprint, enhancementMode, scenario, combatPolicy, fightLengthSeconds, targets, compareScenarios, objective, coverage } = result;
      show({ marketStale: pricesStale, search: { ...result.updatedSearch, market, profileFingerprint, enhancementMode, scenario, combatPolicy, fightLengthSeconds, targets, compareScenarios, objective, coverage } });
    };
    for (let attempt = 0; jobIsActive(payload); attempt++) {
      await verifySpecialization();
      if (payload.result) publish(payload.result, !auctionGearPricesAreFresh(payload.result.market));
      show({ transport: { mode: request.mode, status: payload.status, progress: payload.progress, error: null } });
      payload = await fetchAuctionClientUpdate(payload, scope, signal, onReconnect, attempt);
      if (!isCurrent()) return;
    }
    if (!isCurrent()) return;
    if (payload.status === "failed") {
      if (payload.runMode === "full" && (payload.error === "plan_timeout" || payload.error === "market_stale") && payload.result) {
        await verifySpecialization();
        publish(payload.result, true);
        session.remember({ searchId: payload.result.searchId, mode: request.mode });
      }
      throw new Error(payload.error ?? "auction_plan_unavailable");
    }
    if (payload.status === "cancelled") {
      session.remember({ jobId: undefined, clientRequestId: undefined }); forgetAuctionClientJob(payload.id); request.id = undefined;
      show(stalePrices); tell("cancelled");
      return;
    }
    const { result } = payload;
    await verifySpecialization();
    if (payload.runMode === "full" && result) request.mode = result.kind;
    if (payload.status !== "completed" || !result || result.kind !== request.mode ||
        (body.action === "resume" || body.action === "assemble") && result.searchId !== body.searchId) throw new Error("invalid_plan_result");
    if (initial.action === "poll") session.fillFrom(result);
    publish(result, recoveredCompleted || !auctionGearPricesAreFresh(result.market));
    session.remember({ searchId: result.searchId, jobId: undefined, clientRequestId: undefined, mode: request.mode,
      formIntent: result.kind !== "search" ? session.cache?.formIntent : parseAuctionClientFormIntent({ ...result, ...scope,
        budgetGold: String(result.budgetCopper / 10000), objective: result.objective ?? "dps", selectedSlots: parseAuctionGearSlots(result.selectedSlots) }) ?? undefined });
    forgetAuctionClientJob(payload.id);
    request.id = undefined;
    return { result, recoveredCompleted, jobId: payload.id, full: payload.runMode === "full" };
  }

  /** What to ask next, or nothing when the goal is reached. */
  function next({ result, recoveredCompleted, jobId, full }: NonNullable<Awaited<ReturnType<typeof follow>>>): StartRequest | undefined {
    const policy = session.cache?.orchestration ?? createAuctionGearRunPolicy("quick", request.mode);
    if (full) {
      session.remember({ orchestration: { ...policy, kind: "full", phase: "done" } });
      return;
    }
    const canAssemble = result.kind === "search" && (result.enhancementMode === "enhanced" || result.items.some(item =>
      !selection.excludedOptionIds.includes(item.optionId) && !selection.excludedVariantKeys.includes(auctionGearVariantSelectionKey(item))));
    // A legacy completed-job read restores facts only. Explicit ongoing
    // intent may advance; re-reading a job must not reset its turn budget.
    const transition = advanceAuctionGearRunPolicy(recoveredCompleted && !inheritedPolicy ? { ...policy, phase: "done" } : policy, result, { jobId, canAssemble });
    session.remember({ orchestration: transition.policy, mode: transition.next ?? request.mode });
    if (!transition.next) return;
    request.mode = transition.next;
    const runMode = policy.kind === "full" ? { runMode: "full" as const } : {};
    return transition.next === "search" ? { action: "resume", searchId: result.searchId, ...runMode } : { action: "assemble", searchId: result.searchId, ...selection, ...runMode };
  }

  async function fail(reason: unknown) {
    const message = reason instanceof Error ? reason.message : "auction_plan_unavailable";
    // A later step may have observed changed lots before it failed.
    show(stalePrices);
    if (message === "recovery_profile_mismatch") {
      // Another specialization's owned work must remain untouched.
      show({ search: null, assembly: null, restoredSnapshot: false });
      session.save(null);
      if (request.id) forgetAuctionClientJob(request.id);
      tell("failed", "character_snapshot_changed");
      return;
    }
    const unconfirmed = () => {
      session.remember({ cancellationRequested: true });
      show({ cancellation: "failed" }); tell("failed", "plan_cancellation_unconfirmed");
    };
    if (message === "plan_cancellation_unconfirmed") { unconfirmed(); return; }
    if (request.id && reason instanceof AuctionClientError && reason.reconnect) {
      show({ retryJob: { id: request.id, mode: request.mode, observedActive: request.observedActive } });
    } else if (request.id) {
      const acknowledged = await retireJob(session, request.id, owner(), isCurrent);
      if (!isCurrent()) return;
      if (!acknowledged) { unconfirmed(); return; }
      session.remember({ jobId: undefined, clientRequestId: undefined });
    }
    const pendingInitial = Boolean(!request.id && session.cache?.clientRequestId);
    if (pendingInitial) show({ hasRecovery: true });
    tell("failed", pendingInitial ? "plan_connection_interrupted" : message);
  }

  try {
    if (body.action === "search") {
      body = { ...body, clientRequestId: body.clientRequestId ?? crypto.randomUUID() };
      const formIntent = parseAuctionClientFormIntent(body);
      if (!formIntent) throw new Error("invalid_plan_request");
      // Preserve retry input even if retiring an older job delays this POST.
      // Keep the global active handle unchanged until that older job retires.
      session.remember({ mode, runMode: body.runMode, clientRequestId: body.clientRequestId, formIntent });
    }
    // A new action waits for cancellation cleanup, including a late POST ID.
    await cleanup;
    if (!isCurrent()) return;
    if (body.action !== "poll") {
      await releasePriorAuctionClientJob();
      if (!isCurrent()) return;
      if (hasPendingAuctionClientJob()) throw new Error("plan_cancellation_unconfirmed");
    }
    while (isCurrent()) {
      let job: PlannerJob | undefined;
      if (body.action === "poll") {
        request.id = body.id;
        job = await read<PlannerJob>(auctionClientJobUrl(body.id, scope));
      } else job = await start(body);
      if (!job) return;
      request.id = job.id;
      if (!isCurrent()) {
        // Navigation detaches observation of full work. Only explicit
        // cancellation may delete a late accepted server job.
        if (!request.background || request.cancelled) await retireJob(session, job.id, posted, isCurrent);
        return;
      }
      const finished = await follow(job);
      if (!finished) return;
      const following = next(finished);
      tell(following ? "starting" : "completed");
      if (!following) return;
      body = following;
    }
  } catch (reason) {
    if (isCurrent()) await fail(reason);
  } finally {
    if (session.active === request) session.active = null;
    request.finish();
  }
}
