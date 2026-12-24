import { normalizeAuctionBudgetGold } from "@/lib/wow/auctionGearBudget";
import { auctionClientCacheKey, clearAcknowledgedAuctionClientCache, forgetAuctionClientRequest, hasPendingAuctionClientJob, releasePriorAuctionClientJob,
  removeAuctionClientJob, removeAuctionClientRequest, retireAuctionClient, writeAuctionClientCache,
  type AuctionClientActiveJob, type AuctionClientCache, type AuctionClientFormIntent, type AuctionClientScope } from "@/lib/wow/auctionGearClient";
import { createAuctionGearRunPolicy } from "@/lib/wow/auctionGearRunPolicy";
import { parseAuctionGearCompareScenarios, parseAuctionGearEncounter } from "@/lib/wow/auctionGearScenarios";
import { parseAuctionGearSlots } from "@/lib/wow/auctionGearSelection";
import { noResult, stalePrices, type ActiveRequest, type AssemblyResult, type AuctionGearState, type SearchResult } from "./auctionGearJob";

type Show = (patch: Partial<AuctionGearState> | ((state: AuctionGearState) => Partial<AuctionGearState>)) => void;

/**
 * The search one character, equipment snapshot, specialization and language owns: its running request,
 * its saved handles and its cancellation. It outlives renders; `show` puts what the reader sees on the page.
 */
export class AuctionGearSession {
  readonly cacheKey: string;
  active: ActiveRequest | null = null;
  recovery: AbortController | null = null;
  cache: AuctionClientCache | null = null;
  /** A restored job whose specialization the server has not confirmed yet. */
  unverifiedJobId: string | null = null;
  restoreAfterCancellation = false;
  private acceptedBudget = "10000";
  private cancelling: Promise<boolean> | null = null;
  private generation = 0;
  private alive = true;

  readonly scope: AuctionClientScope;
  readonly snapshotKey: string;
  readonly specializationSlug: string;
  readonly show: Show;

  constructor(scope: AuctionClientScope, snapshotKey: string, specializationSlug: string, show: Show) {
    this.scope = scope;
    this.snapshotKey = snapshotKey;
    this.specializationSlug = specializationSlug;
    this.show = show;
    this.cacheKey = auctionClientCacheKey(scope, specializationSlug);
  }

  /** Retires a pending request only on a real unmount: recovery retries and StrictMode replay keep the same server job alive. */
  mount() {
    const generation = ++this.generation;
    this.alive = true;
    return () => {
      const pendingRequestId = !this.active ? this.cache?.clientRequestId : undefined;
      queueMicrotask(() => {
        if (this.generation !== generation) return;
        this.alive = false;
        if (pendingRequestId && this.cache?.runMode !== "full") retireAuctionClient(removeAuctionClientRequest(pendingRequestId, this.scope));
      });
    };
  }

  /** Tells later whether the page is still the one that asked. */
  owner() {
    const { generation } = this;
    return () => this.alive && this.generation === generation;
  }

  remember(update: Partial<AuctionClientCache>) {
    this.save({ version: 1, profileKey: this.snapshotKey, mode: "search", excludedOptionIds: [], ...this.cache, ...update });
  }

  save(cache: AuctionClientCache | null) {
    this.cache = cache;
    writeAuctionClientCache(this.cacheKey, cache && (cache.searchId || cache.jobId || cache.clientRequestId) ? cache : null);
  }

  /** Nothing found so far applies to a changed form. */
  clear() {
    this.unverifiedJobId = null;
    this.show({ ...noResult, excluded: new Set(), excludedVariantKeys: new Set(), restoredSnapshot: false });
  }

  /** The accepted amount is kept apart from the keyboard draft. True when it changed. */
  acceptBudget(value: string) {
    const amount = normalizeAuctionBudgetGold(value, this.scope.locale);
    if (amount === this.acceptedBudget) return false;
    this.acceptedBudget = amount;
    return true;
  }

  /** Puts a saved search back into the form. */
  fill(value: Omit<AuctionClientFormIntent, "characterSlug" | "locale">) {
    const encounter = parseAuctionGearEncounter(value);
    const compareScenarios = parseAuctionGearCompareScenarios(value.compareScenarios);
    this.acceptBudget(value.budgetGold);
    const saved = this.cache?.buildMode;
    this.show({ budget: value.budgetGold, objective: value.objective, selectedSlots: value.selectedSlots, compareScenarios,
      scenario: encounter.scenario, combatPolicy: encounter.combatPolicy, fightLengthSeconds: encounter.fightLengthSeconds, targets: encounter.targets,
      buildMode: value.enhancementMode !== "equipment" ? "enhanced" : saved === "quick" || saved === "full" ? saved : this.cache?.orchestration?.kind === "full" ? "full" : "quick" });
  }

  fillFrom(result: SearchResult | AssemblyResult) {
    this.fill({ ...result, budgetGold: String(result.budgetCopper / 10000), objective: result.objective ?? "dps", selectedSlots: parseAuctionGearSlots(result.selectedSlots) });
  }

  /** Stops watching when the page goes away or restores again; full work goes on without it. */
  detach() {
    const current = this.active;
    this.active = null;
    current?.controller.abort();
    if (!current) return;
    const nonce = this.cache?.clientRequestId;
    retireAuctionClient(current.done, current.background && !current.cancelled ? Promise.resolve()
      : current.id ? removeAuctionClientJob(current.id) : nonce ? removeAuctionClientRequest(nonce, this.scope) : Promise.resolve());
  }

  /** Asks the server to retire the work; true once it is acknowledged. */
  async cancel(discovered?: AuctionClientActiveJob | null): Promise<boolean> {
    if (this.cancelling) return this.cancelling;
    const current = this.active;
    if (current) current.cancelled = true;
    const mode = current?.mode ?? discovered?.mode ?? this.cache?.mode ?? "search";
    const jobId = current?.id ?? this.cache?.jobId ?? discovered?.id;
    const nonce = this.cache?.clientRequestId;
    this.active = null; current?.controller.abort();
    const recovery = this.recovery;
    this.recovery = null; recovery?.abort();
    // The handles remain recoverable until the server acknowledges retirement.
    this.remember({ jobId, mode, cancellationRequested: true, orchestration: { ...(this.cache?.orchestration ?? createAuctionGearRunPolicy("quick", mode)), phase: "done" } });
    // Keep intermediate DPS results, but require a successful market check
    // before treating their purchases as verified after an interrupted step.
    this.show({ ...stalePrices, cancellation: "pending", retryJob: null, hasRecovery: false, transport: { mode, status: "starting", progress: null, error: "plan_cancelling" } });
    const ownsScope = this.owner();
    const work = (async () => {
      let acknowledged = true;
      if (jobId || nonce) {
        const response = jobId ? await removeAuctionClientJob(jobId) : await removeAuctionClientRequest(nonce!, this.scope);
        acknowledged = Boolean(response?.ok || jobId && response?.status === 404);
      }
      // A different scope may have left the globally owned job awaiting cleanup.
      if (acknowledged && hasPendingAuctionClientJob()) {
        await releasePriorAuctionClientJob();
        acknowledged = !hasPendingAuctionClientJob();
      }
      if (acknowledged && nonce) forgetAuctionClientRequest(nonce);
      if (!ownsScope()) {
        if (acknowledged) clearAcknowledgedAuctionClientCache(this.cacheKey, { profileKey: this.snapshotKey, jobId, clientRequestId: nonce });
      } else if (acknowledged) {
        this.remember({ jobId: undefined, clientRequestId: undefined, cancellationRequested: undefined });
        const again = this.restoreAfterCancellation;
        this.restoreAfterCancellation = false;
        this.show(state => ({ cancellation: null, discovered: null, ownerLookupFailed: false, transport: { mode, status: "cancelled", progress: null, error: null },
          recoveryAttempt: state.recoveryAttempt + (again ? 1 : 0) }));
      } else {
        this.show({ cancellation: "failed", transport: { mode, status: "failed", progress: null, error: "plan_cancellation_unconfirmed" } });
      }
      return acknowledged;
    })();
    this.cancelling = work;
    // A successful nonce cancellation is durable even before a late POST arrives.
    // The next POST still waits for its late acknowledgement/ID cleanup.
    retireAuctionClient(...(current ? [current.done] : []), work);
    try { return await work; } finally { if (this.cancelling === work) this.cancelling = null; }
  }
}
