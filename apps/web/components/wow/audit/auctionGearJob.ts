import type { CombatPolicy } from "@/lib/wow/gear/combatPolicy";
import type { AuctionClientActiveRecovery, AuctionClientBuildMode, AuctionClientScope } from "@/lib/wow/auctionGearClient";
import type { AuctionGearJob } from "@/lib/wow/auctionGearJobs";
import type { AuctionGearRecommendationGroup } from "@/lib/wow/auctionGearRecommendations";
import type { AuctionGearEncounter } from "@/lib/wow/auctionGearScenarios";
import type { AuctionGearSlot } from "@/lib/wow/auctionGearSelection";
import type { AuctionGearAssemblyResult, AuctionGearSearchResult, AuctionPlanProgress } from "@/lib/wow/auctionGearTypes";

// What the search form and the service say to each other.

type Metadata = { enhancementMode?: "equipment" | "enhanced"; combatPolicy?: CombatPolicy; fightLengthSeconds?: number; targets?: number; compareScenarios?: AuctionGearEncounter[] } & Pick<NonNullable<AuctionGearJob["result"]>, "market" | "profileFingerprint" | "scenario" | "coverage" | "objective">;
export type SearchResult = AuctionGearSearchResult & Metadata;
export type AssemblyResult = AuctionGearAssemblyResult & Metadata;
export type PlannerJob = Omit<AuctionGearJob, "result"> & { result: SearchResult | AssemblyResult | null };
export type Mode = "search" | "assembly";
export type Transport = { mode: Mode; status: PlannerJob["status"] | "starting"; progress: AuctionPlanProgress | null; error: string | null };
type SearchRequest = { enhancementMode?: "equipment" | "enhanced"; combatPolicy?: CombatPolicy; fightLengthSeconds?: number; targets?: number; compareScenarios?: AuctionGearEncounter[]; action: "search"; clientRequestId?: string; characterSlug: string; budgetGold: string; selectedSlots: AuctionGearSlot[]; scenario: string; objective: "value" | "dps"; locale: "ru" | "en" };
type PollRequest = { action: "poll"; id: string; observedActive?: boolean };
export type StartRequest = (SearchRequest | { action: "resume"; searchId: string; clientRequestId?: string } | { action: "assemble"; searchId: string; excludedOptionIds: string[]; excludedVariantKeys: string[]; clientRequestId?: string }) & { runMode?: "full" };
export type RequestBody = StartRequest | PollRequest;
export type ActiveRequest = { mode: Mode; controller: AbortController; background?: boolean; cancelled?: boolean; id?: string; observedActive?: boolean; done: Promise<void>; finish: () => void };
export const jobIsActive = (job: Pick<PlannerJob, "status">) => job.status === "queued" || job.status === "running";
export const sameSelection = (a: readonly string[] = [], b: readonly string[] = []) => { const left = new Set(a), right = new Set(b); return left.size === right.size && [...left].every(key => right.has(key)); };

type Exclusions = { excludedOptionIds: readonly string[]; excludedVariantKeys?: readonly string[] };
export const sameExclusions = (a: Exclusions, b: Exclusions) => sameSelection(a.excludedOptionIds, b.excludedOptionIds) && sameSelection(a.excludedVariantKeys, b.excludedVariantKeys);

export type Recovery = { kind: "recovery"; search: SearchResult; assembly: AssemblyResult | null;
  excludedOptionIds: string[]; excludedVariantKeys?: string[]; activeJob: PlannerJob | null; needsRefresh: true };

export const plansUrl = "/api/wow/auction-gear-plans";
export const checkpointUrl = (searchId: string, scope: AuctionClientScope) => `${plansUrl}?${new URLSearchParams({ searchId, ...scope })}`;
export const latestUrl = (scope: AuctionClientScope) => `${plansUrl}?${new URLSearchParams({ latest: "1", ...scope })}`;

export type AuctionGearForm = {
  budget: string; buildMode: AuctionClientBuildMode; objective: "value" | "dps"; selectedSlots: AuctionGearSlot[];
  scenario: string; combatPolicy?: CombatPolicy; fightLengthSeconds: number; targets: number; compareScenarios: AuctionGearEncounter[];
};

export type AuctionGearState = AuctionGearForm & {
  initializing: boolean;
  search: SearchResult | null; marketStale: boolean;
  assembly: AssemblyResult | null; assemblyStale: boolean;
  excluded: Set<string>; excludedVariantKeys: Set<string>;
  transport: Transport | null;
  retryJob: { id: string; mode: Mode; observedActive?: boolean } | null;
  hasRecovery: boolean; recoveryAttempt: number; restoredSnapshot: boolean;
  cancellation: "pending" | "failed" | null;
  discovered: AuctionClientActiveRecovery | null; ownerLookupFailed: boolean;
  /** Switching the goal retires the old budgeted loadout. Individual measured swaps can
   * still be ranked immediately until a slot, budget, encounter or price changes. */
  measured: { market: SearchResult["market"]; groups: AuctionGearRecommendationGroup[] } | null;
};

export const noResult = { search: null, assembly: null, assemblyStale: false, marketStale: false };
export const stalePrices = { assemblyStale: true, marketStale: true };

export const firstState = (): AuctionGearState => ({
  ...noResult, budget: "10000", buildMode: "quick", objective: "value", selectedSlots: [], scenario: "single-target", fightLengthSeconds: 120, targets: 1, compareScenarios: [],
  initializing: true, excluded: new Set(), excludedVariantKeys: new Set(), transport: null, retryJob: null, hasRecovery: false, recoveryAttempt: 0, restoredSnapshot: false,
  cancellation: null, discovered: null, ownerLookupFailed: false, measured: null,
});
