import type { CombatPolicy } from "@/lib/wow/gear/combatPolicy";
import type { AuctionGearJob } from "@/lib/wow/auctionGearJobs";
import type { AuctionGearEncounter } from "@/lib/wow/auctionGearScenarios";
import type { AuctionGearSlot } from "@/lib/wow/auctionGearSelection";
import type { AuctionGearAssemblyResult, AuctionGearSearchResult, AuctionPlanProgress } from "@/lib/wow/auctionGearTypes";

// What the search form and the service say to each other.

export type Metadata = { enhancementMode?: "equipment" | "enhanced"; combatPolicy?: CombatPolicy; fightLengthSeconds?: number; targets?: number; compareScenarios?: AuctionGearEncounter[] } & Pick<NonNullable<AuctionGearJob["result"]>, "market" | "profileFingerprint" | "scenario" | "coverage" | "objective">;
export type SearchResult = AuctionGearSearchResult & Metadata;
export type AssemblyResult = AuctionGearAssemblyResult & Metadata;
export type PlannerJob = Omit<AuctionGearJob, "result"> & { result: SearchResult | AssemblyResult | null };
export type Mode = "search" | "assembly";
export type Transport = { mode: Mode; status: PlannerJob["status"] | "starting"; progress: AuctionPlanProgress | null; error: string | null };
export type SearchRequest = { enhancementMode?: "equipment" | "enhanced"; combatPolicy?: CombatPolicy; fightLengthSeconds?: number; targets?: number; compareScenarios?: AuctionGearEncounter[]; action: "search"; clientRequestId?: string; characterSlug: string; budgetGold: string; selectedSlots: AuctionGearSlot[]; scenario: string; objective: "value" | "dps"; locale: "ru" | "en" };
export type RequestBody = (SearchRequest | { action: "resume"; searchId: string; clientRequestId?: string } | { action: "assemble"; searchId: string; excludedOptionIds: string[]; excludedVariantKeys: string[]; clientRequestId?: string } | { action: "poll"; id: string; observedActive?: boolean }) & { runMode?: "full" };
export type ActiveRequest = { mode: Mode; controller: AbortController; background?: boolean; cancelled?: boolean; id?: string; observedActive?: boolean; done: Promise<void>; finish: () => void };
export const jobIsActive = (job: Pick<PlannerJob, "status">) => job.status === "queued" || job.status === "running";
export const sameSelection = (a: readonly string[] = [], b: readonly string[] = []) => { const left = new Set(a), right = new Set(b); return left.size === right.size && [...left].every(key => right.has(key)); };
export type Recovery = { kind: "recovery"; search: SearchResult; assembly: AssemblyResult | null;
  excludedOptionIds: string[]; excludedVariantKeys?: string[]; activeJob: PlannerJob | null; needsRefresh: true };
