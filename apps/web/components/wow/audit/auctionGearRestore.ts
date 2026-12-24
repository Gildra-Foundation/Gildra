import { AuctionClientError, auctionClientRequestUrl, fetchAuctionClientResult, forgetAuctionClientJob, parseAuctionClientActiveRecovery, parseAuctionClientRecentRecovery, readAuctionClientCache,
  rememberAuctionClientJob, removeAuctionClientRequest, waitForAuctionClientRetirement, writeAuctionClientCache, type AuctionClientActiveRecovery, type AuctionClientCache } from "@/lib/wow/auctionGearClient";
import { auctionGearVariantSelectionKey } from "@/lib/wow/auctionGearExclusions";
import { auctionGearResultMatchesIntent } from "@/lib/wow/auctionGearResult";
import { auctionGearSearchRunPhase, createAuctionGearRunPolicy } from "@/lib/wow/auctionGearRunPolicy";
import { readStored } from "@/lib/client/stored";
import { checkpointUrl, jobIsActive, latestUrl, noResult, plansUrl, sameExclusions, stalePrices, type Mode, type PlannerJob, type Recovery } from "./auctionGearJob";
import { runAuctionGear } from "./auctionGearRun";
import type { AuctionGearSession } from "./auctionGearSession";

const codeOf = (error: unknown, otherwise: string) => error instanceof Error ? error.message : otherwise;
const isGone = (code: string) => ["search_not_found", "search_expired", "plan_not_found"].includes(code);
const excludedSets = (value: { excludedOptionIds: readonly string[]; excludedVariantKeys?: readonly string[] }) =>
  ({ excluded: new Set(value.excludedOptionIds), excludedVariantKeys: new Set(value.excludedVariantKeys ?? []) });
const watch = (session: AuctionGearSession, job: PlannerJob, mode: Mode) =>
  runAuctionGear(session, { action: "poll", id: job.id, observedActive: jobIsActive(job) }, mode);

/** Where the chosen objective is remembered between visits. */
export const objectiveKey = (session: AuctionGearSession) => `${session.cacheKey}:${session.snapshotKey}:objective`;

/** Brings back what this tab was doing before a reload, or the last full search of a new tab. Returns the way to stop. */
export function restoreAuctionGear(session: AuctionGearSession) {
  const stored = readAuctionClientCache(session.cacheKey);
  const saved = stored?.profileKey === session.snapshotKey ? stored : null;
  if (stored && !saved) writeAuctionClientCache(session.cacheKey, null);
  session.cache = saved;
  const controller = new AbortController();
  let mounted = true;
  void (async () => {
    await Promise.resolve();
    if (!mounted) return;
    if (!saved?.formIntent) {
      const objective = readStored(objectiveKey(session));
      if (objective === "value" || objective === "dps") session.show({ objective });
    }
    if (saved) {
      session.show({ initializing: false });
      await restoreSaved(session, saved, controller);
    } else {
      if (!stored) await restoreLatest(session, controller);
      if (mounted) session.show({ initializing: false });
    }
  })();
  return () => {
    mounted = false; controller.abort();
    if (session.recovery === controller) session.recovery = null;
    session.detach();
  };
}

async function restoreLatest(session: AuctionGearSession, controller: AbortController) {
  const { scope, show } = session, { signal } = controller;
  session.recovery = controller;
  try {
    const found = parseAuctionClientRecentRecovery(await fetchAuctionClientResult<unknown>(latestUrl(scope), signal, () => {}), scope);
    if (signal.aborted || !found) return;
    const { job, formIntent, specializationSlug, excludedOptionIds, excludedVariantKeys } = found;
    if (specializationSlug && specializationSlug !== session.specializationSlug) return;
    session.unverifiedJobId = specializationSlug ? null : job.id;
    const mode = job.mode ?? "search";
    session.remember({ jobId: job.id, runMode: "full", mode, formIntent, buildMode: formIntent.enhancementMode === "equipment" ? "full" : "enhanced",
      excludedOptionIds, excludedVariantKeys, orchestration: createAuctionGearRunPolicy("full", mode) });
    session.fill(formIntent);
    show({ restoredSnapshot: true, ...excludedSets(found) });
    rememberAuctionClientJob(scope, job.id);
    await runAuctionGear(session, { action: "poll", id: job.id, observedActive: jobIsActive(job) }, mode);
  } catch (error) {
    if (!signal.aborted) show({ transport: { mode: "search", status: "failed", progress: null, error: codeOf(error, "plan_connection_interrupted") } });
  } finally {
    if (session.recovery === controller) session.recovery = null;
  }
}

async function restoreSaved(session: AuctionGearSession, saved: AuctionClientCache, controller: AbortController) {
  const { scope, show } = session, { signal } = controller;
  const { searchId, clientRequestId, formIntent, mode } = saved;
  if (formIntent?.characterSlug === scope.characterSlug && formIntent.locale === scope.locale) session.fill(formIntent);
  if (saved.cancellationRequested) {
    session.restoreAfterCancellation = Boolean(searchId);
    show(excludedSets(saved));
    await session.cancel();
    return;
  }
  if (saved.jobId && !searchId) {
    show(excludedSets(saved));
    await runAuctionGear(session, { action: "poll", id: saved.jobId }, mode);
    return;
  }
  if (!searchId && !clientRequestId) return;

  /** Shows the saved search with the exclusions of this tab. `matches` is false when the form has moved on since. */
  const openCheckpoint = async (onReconnect = () => {}) => {
    const found = await fetchAuctionClientResult<Recovery>(checkpointUrl(searchId!, scope), signal, onReconnect);
    signal.throwIfAborted();
    if (found.kind !== "recovery" || found.search.searchId !== searchId) throw new Error("invalid_plan_result");
    const matches = !formIntent || auctionGearResultMatchesIntent(formIntent, found.search);
    const selectionChanged = !sameExclusions(saved, found);
    if (matches) {
      session.fillFrom(found.search);
      show({ ...stalePrices, ...excludedSets(saved), search: found.search, assembly: selectionChanged ? null : found.assembly });
    } else show(noResult);
    return { found, matches, selectionChanged };
  };
  const failed = (error: string, hasRecovery = true) => show({ hasRecovery, transport: { mode, status: "failed", progress: null, error } });
  const reconnecting = (mode: Mode) => () => { if (!signal.aborted) show({ transport: { mode, status: "starting", progress: null, error: "plan_reconnecting" } }); };
  const opened = { mode: "search", status: "completed", progress: null, error: null } as const;

  session.recovery = controller;
  show({ transport: { mode, status: "starting", progress: null, error: null } });
  try {
    await waitForAuctionClientRetirement();
    signal.throwIfAborted();
    if (clientRequestId) {
      const job = await fetchAuctionClientResult<PlannerJob>(auctionClientRequestUrl(clientRequestId, scope), signal, reconnecting(mode));
      if (signal.aborted) return;
      if (typeof job.id !== "string" || !job.id) throw new Error("invalid_plan_result");
      // A pending assembly may be restored after a reload. Keep its owned
      // search/checkpoint visible even if that job was interrupted. The nonce can
      // belong to a newer search: then the old checkpoint must neither overwrite
      // the new objective nor prevent polling that job.
      const checkpoint = searchId ? await openCheckpoint() : null;
      if (checkpoint?.matches && checkpoint.selectionChanged) {
        session.remember({ jobId: job.id });
        await session.cancel();
        return;
      }
      const recoveredMode = job.mode ?? mode;
      session.save({ ...saved, searchId: checkpoint?.matches === false ? undefined : searchId, jobId: job.id, mode: recoveredMode });
      rememberAuctionClientJob(scope, job.id);
      show({ hasRecovery: false });
      await watch(session, job, recoveredMode);
      return;
    }
    const { found, matches, selectionChanged } = await openCheckpoint(reconnecting("search"));
    // A form edit can retire an old job while preserving a newer safe draft.
    // The owned old checkpoint anchors recovery; its prices/results do not apply to that draft.
    if (!matches) { show({ hasRecovery: false, transport: null }); return; }
    session.save({ ...saved, jobId: undefined });
    show({ transport: opened });
    const { activeJob, search } = found;
    if (activeJob && !selectionChanged) { await watch(session, activeJob, activeJob.mode ?? activeJob.result?.kind ?? mode); return; }
    if (activeJob) { session.remember({ jobId: activeJob.id }); await session.cancel(); return; }
    if (saved.jobId) forgetAuctionClientJob(saved.jobId);
    const policy = saved.orchestration;
    if (!policy || policy.phase === "done" || selectionChanged) return;
    const { excludedOptionIds, excludedVariantKeys = [] } = saved;
    const canAssemble = search.enhancementMode === "enhanced" || search.items.some(item => !excludedOptionIds.includes(item.optionId) && !excludedVariantKeys.includes(auctionGearVariantSelectionKey(item)));
    const phase = policy.phase === "search" ? auctionGearSearchRunPhase(policy, search.searchComplete, canAssemble) : "assembly";
    session.remember({ orchestration: { ...policy, phase }, ...(phase === "done" ? {} : { mode: phase }) });
    if (phase !== "done") await runAuctionGear(session, phase === "search" ? { action: "resume", searchId: search.searchId }
      : { action: "assemble", searchId: search.searchId, excludedOptionIds, excludedVariantKeys }, phase);
  } catch (error) {
    if (signal.aborted) return;
    const code = codeOf(error, "auction_plan_unavailable");
    if (!isGone(code)) { failed(code); return; }
    if (clientRequestId) {
      // A missing lookup can race a delayed POST. Cancel its identity
      // durably before allowing the browser to forget that intent.
      const cancelled = await removeAuctionClientRequest(clientRequestId, scope);
      if (signal.aborted) return;
      if (!cancelled?.ok) { failed("plan_connection_interrupted"); return; }
      if (searchId) {
        try {
          const { matches } = await openCheckpoint();
          // The old intent was cancelled. Keep its owned checkpoint; any
          // newer active job needs an explicit, separately validated action.
          if (matches) session.save({ ...saved, jobId: undefined, clientRequestId: undefined });
          show({ hasRecovery: false, transport: matches ? opened : null });
          return;
        } catch (fallbackError) {
          if (signal.aborted) return;
          const fallbackCode = codeOf(fallbackError, "auction_plan_unavailable");
          if (!isGone(fallbackCode)) { failed(fallbackCode); return; }
        }
      }
    }
    session.save(null);
    failed("recovery_expired", false);
  } finally {
    if (session.recovery === controller) session.recovery = null;
  }
}

/** Runs `work` as this page's only recovery request; a failure is told once, if the page is still there. */
async function recover(session: AuctionGearSession, mode: Mode, work: (signal: AbortSignal, isCurrent: () => boolean) => Promise<void>, onFailure = () => {}) {
  const controller = new AbortController(), ownsScope = session.owner();
  const isCurrent = () => ownsScope() && !controller.signal.aborted;
  session.recovery = controller;
  session.show({ transport: { mode, status: "starting", progress: null, error: null } });
  try {
    await work(controller.signal, isCurrent);
  } catch (error) {
    if (!isCurrent()) return;
    onFailure();
    session.show({ transport: { mode, status: "failed", progress: null, error: codeOf(error, "plan_connection_interrupted") } });
  } finally {
    if (session.recovery === controller) session.recovery = null;
  }
}

/** Looks for a running calculation of this account that this tab does not know. */
export function findOwnedCalculation(session: AuctionGearSession) {
  if (session.active || session.recovery) return;
  return recover(session, "search", async (signal, isCurrent) => {
    const found = parseAuctionClientActiveRecovery(await fetchAuctionClientResult<unknown>(`${plansUrl}?active=1`, signal, () => {}));
    if (isCurrent()) session.show({ discovered: found.activeJob ? found : null, ownerLookupFailed: false, transport: null });
  }, () => session.show({ ownerLookupFailed: true }));
}

/** Opens the calculation found by `findOwnedCalculation` and watches it from here. */
export function openOwnedCalculation(session: AuctionGearSession, { activeJob: job, formIntent: intent }: AuctionClientActiveRecovery) {
  const { scope, show } = session;
  if (!job || !intent || job.scope.characterSlug !== scope.characterSlug || job.scope.locale !== scope.locale || session.active) return;
  session.fill(intent);
  return recover(session, job.mode, async (signal, isCurrent) => {
    let restored: Partial<AuctionClientCache> = {};
    if (job.searchId) {
      // Initial search IDs are durable before their first public DTO. Only
      // this exact missing-DTO response may fall through to the explicitly
      // opened, scoped job. Assembly must restore its current exclusions.
      const previous = await fetchAuctionClientResult<Recovery>(checkpointUrl(job.searchId, scope), signal, () => {}).catch((error: unknown) => {
        if (job.mode === "search" && error instanceof AuctionClientError && error.status === 404 && error.message === "search_not_found") return "missing" as const;
        throw error;
      });
      if (!isCurrent()) return;
      if (previous !== "missing") {
        if (previous?.kind !== "recovery" || previous.search.searchId !== job.searchId || !auctionGearResultMatchesIntent(intent, previous.search)) throw new Error("invalid_plan_result");
        show({ ...stalePrices, ...excludedSets(previous), search: previous.search, assembly: previous.assembly });
        restored = { searchId: job.searchId, excludedOptionIds: previous.excludedOptionIds, excludedVariantKeys: previous.excludedVariantKeys ?? [] };
      }
    }
    // Persist a polling handle only with its authoritative assembly selection.
    // A failed context lookup can be retried through owner discovery after reload.
    const enhanced = intent.enhancementMode !== "equipment";
    session.remember({ jobId: job.id, clientRequestId: undefined, mode: job.mode, formIntent: intent, runMode: job.runMode, buildMode: enhanced ? "enhanced" : job.runMode === "full" ? "full" : "quick",
      ...(job.runMode === "full" || intent.enhancementMode === "enhanced" ? { orchestration: createAuctionGearRunPolicy("full", job.mode) } : {}), ...restored });
    rememberAuctionClientJob(job.scope, job.id);
    show({ discovered: null, ownerLookupFailed: false });
    await runAuctionGear(session, { action: "poll", id: job.id, observedActive: true }, job.mode);
  });
}
