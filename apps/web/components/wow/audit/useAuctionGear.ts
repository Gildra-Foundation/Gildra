import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { writeStored } from "@/lib/client/stored";
import { getTalentSpecTheme } from "@/lib/talentSpecThemes";
import { normalizeAuctionBudgetGold } from "@/lib/wow/auctionGearBudget";
import { parseAuctionClientFormIntent, rememberAuctionClientJob } from "@/lib/wow/auctionGearClient";
import { auctionGearVariantSelectionKey } from "@/lib/wow/auctionGearExclusions";
import { auctionGearMarketExpiry, auctionGearPricesAreFresh } from "@/lib/wow/auctionGearFreshness";
import { getAuctionGearRecommendationGroups } from "@/lib/wow/auctionGearRecommendations";
import { createAuctionGearRunPolicy, type AuctionGearRunPolicy } from "@/lib/wow/auctionGearRunPolicy";
import { parseAuctionGearSlots } from "@/lib/wow/auctionGearSelection";
import type { CharacterAuditSnapshot } from "@/lib/wow/characterAudit";
import { retailCalibration, retailEndpoint } from "@/lib/wow/gear/characterCalibration";
import { incompatibleTalents, missingGenerator } from "@/lib/wow/gear/combatPolicy";
import { useAuctionCalibration } from "@/lib/wow/gear/useAuctionCalibration";
import { firstState, sameSelection, type AuctionGearForm, type AuctionGearState } from "./auctionGearJob";
import { findOwnedCalculation, objectiveKey, openOwnedCalculation, restoreAuctionGear } from "./auctionGearRestore";
import { runAuctionGear } from "./auctionGearRun";
import { AuctionGearSession } from "./auctionGearSession";
import type { GearSourceRequest } from "./CharacterEquipment";

export type AuctionGearProps = { characterSlug: string; snapshotKey: string; specializationSlug: string; localePrefix?: "" | "/ru";
  request?: GearSourceRequest; snapshot?: CharacterAuditSnapshot };

export type AuctionGear = ReturnType<typeof useAuctionGear>;

/** Opens the folded settings around a field, so the browser can point at it. */
export function revealSettingsField(field: HTMLElement | null) {
  for (let details = field?.closest("details"); details; details = details.parentElement?.closest("details") ?? null) details.open = true;
}

/** The auction search of one character: the form, the running calculation and every action on them. */
export function useAuctionGear({ characterSlug, snapshotKey, specializationSlug, localePrefix = "/ru", snapshot }: AuctionGearProps, panel: RefObject<HTMLElement | null>) {
  const locale: "ru" | "en" = localePrefix === "/ru" ? "ru" : "en";
  const [state, setState] = useState(firstState);
  const show = useCallback((patch: Partial<AuctionGearState> | ((state: AuctionGearState) => Partial<AuctionGearState>)) =>
    setState(previous => ({ ...previous, ...(typeof patch === "function" ? patch(previous) : patch) })), []);
  // The component is keyed by everything a session belongs to.
  const [session] = useState(() => new AuctionGearSession({ characterSlug, locale }, snapshotKey, specializationSlug, show));
  const suggestionFocusSlot = useRef<string | null>(null);
  const editFocusRequested = useRef(false);

  const { budget, buildMode, objective, selectedSlots, scenario, combatPolicy, fightLengthSeconds, targets, compareScenarios,
    initializing, search, marketStale, assembly, excluded, excludedVariantKeys, transport, retryJob, hasRecovery, recoveryAttempt, cancellation, discovered, ownerLookupFailed, measured } = state;
  let validBudget = true;
  try { normalizeAuctionBudgetGold(budget, locale); } catch { validBudget = false; }
  const role = getTalentSpecTheme(specializationSlug)?.role;
  const supported = role === "melee" || role === "ranged";
  const running = transport?.status === "starting" || transport?.status === "queued" || transport?.status === "running";
  const invalidRotation = combatPolicy?.rules.length === 0 || !!missingGenerator(combatPolicy) || incompatibleTalents(combatPolicy, undefined, snapshot?.unavailableRotationButtons);
  const formLocked = initializing || running || Boolean(cancellation || discovered?.activeJob || ownerLookupFailed);
  const recommendationGroups = useMemo(() => getAuctionGearRecommendationGroups(
    search?.items.filter(item => selectedSlots.some(slot => slot === item.slotType)) ?? [],
    { excludedOptionIds: excluded, excludedVariantKeys }), [search, selectedSlots, excluded, excludedVariantKeys]);
  const available = search?.items.some(item => !excluded.has(item.optionId) && !excludedVariantKeys.has(auctionGearVariantSelectionKey(item)));
  const canBuildLoadout = available || search?.searchComplete && search.enhancementMode === "enhanced";
  const selectionLocked = !validBudget || Boolean(cancellation || running && transport?.mode !== "search");

  useAuctionCalibration(retailEndpoint, initializing ? undefined : supported && !formLocked && !search && !assembly && !invalidRotation
    ? retailCalibration(snapshot, locale, { scenario, fightLengthSeconds, targets, combatPolicy }) : null);

  useEffect(() => session.mount(), [session]);
  useEffect(() => restoreAuctionGear(session), [session, recoveryAttempt]);

  useEffect(() => {
    if (formLocked || !editFocusRequested.current) return;
    editFocusRequested.current = false;
    panel.current?.querySelector<HTMLInputElement>('input[name="budgetGold"]')?.focus();
  }, [formLocked, panel]);

  // Timers and tab re-entry can only expire prices. Only newly verified server
  // work may clear stale state, never a cached completed job or wall-clock tick.
  const searchMarket = search?.market ?? measured?.market, assemblyMarket = assembly?.market;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const now = Date.now();
      let nextExpiry = Infinity;
      for (const [market, expired] of [[searchMarket, { marketStale: true }], [assemblyMarket, { assemblyStale: true }]] as const) {
        if (!market) continue;
        if (!auctionGearPricesAreFresh(market, now)) show(expired);
        else nextExpiry = Math.min(nextExpiry, auctionGearMarketExpiry(market));
      }
      if (Number.isFinite(nextExpiry)) timer = setTimeout(check, Math.max(1, nextExpiry - now + 1));
    };
    check();
    const visible = () => { if (document.visibilityState === "visible") check(); };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", visible);
    return () => { clearTimeout(timer); window.removeEventListener("focus", check); document.removeEventListener("visibilitychange", visible); };
  }, [searchMarket, assemblyMarket, show]);

  useEffect(() => {
    const slot = suggestionFocusSlot.current;
    if (!slot) return;
    suggestionFocusSlot.current = null;
    const group = [...(panel.current?.querySelectorAll<HTMLElement>("[data-auction-slot]") ?? [])].find(element => element.dataset.auctionSlot === slot);
    const summary = group?.querySelector<HTMLElement>("summary") ?? panel.current?.querySelector<HTMLElement>("[data-auction-exclusions] > summary");
    summary?.focus();
  }, [recommendationGroups, panel]);

  const cancel = () => session.cancel(discovered?.activeJob);
  const retryRecovery = () => show(({ recoveryAttempt }) => ({ recoveryAttempt: recoveryAttempt + 1 }));
  const reconnect = () => { if (retryJob) void runAuctionGear(session, { action: "poll", id: retryJob.id, observedActive: retryJob.observedActive }, retryJob.mode); };

  /** Drops the result of the previous form. The promise tells when the server let its work go. */
  function invalidate(draft: Partial<AuctionGearForm> = {}): Promise<boolean> | null {
    if (draft.objective && search && search.enhancementMode !== "enhanced" && !running && !marketStale && validBudget) show({ measured: { market: search.market, groups: recommendationGroups } });
    else if (!draft.objective || marketStale || !validBudget) show({ measured: null });
    const needsRetirement = Boolean(retryJob || hasRecovery || session.cache?.jobId || session.cache?.clientRequestId || session.cache?.cancellationRequested);
    let retirement: Promise<boolean> | null = null;
    if (needsRetirement) {
      try {
        const form = { budget, buildMode, objective, selectedSlots, scenario, combatPolicy, fightLengthSeconds, targets, compareScenarios, ...draft };
        const intent = parseAuctionClientFormIntent({ ...form, characterSlug, locale, enhancementMode: form.buildMode === "enhanced" ? "enhanced" : "equipment", budgetGold: normalizeAuctionBudgetGold(form.budget, locale) });
        if (intent) session.remember({ formIntent: intent, buildMode: form.buildMode });
      } catch { /* Invalid drafts are not restored from storage. Keep the owned handles until acknowledgement. */ }
      retirement = cancel();
    }
    session.clear();
    if (!needsRetirement) {
      show({ transport: null, retryJob: null, hasRecovery: false });
      session.save(null);
    }
    return retirement;
  }

  /** A setting that changes what is searched for. */
  function edit(patch: Partial<AuctionGearForm>) {
    show(patch);
    invalidate(patch);
  }

  function editBudget(value: string) {
    show({ budget: value });
    try { if (!session.acceptBudget(value)) return; }
    catch { return; } // Retain facts and ownership while the draft is incomplete; actions stay disabled.
    invalidate({ budget: value });
  }

  function changeObjective(value: string) {
    if (value !== "value" && value !== "dps" || value === objective) return;
    writeStored(objectiveKey(session), value);
    edit({ objective: value });
  }

  function changeBuildMode(value: string) {
    if (value !== "quick" && value !== "full" && value !== "enhanced" || value === buildMode || formLocked) return;
    if ((value === "enhanced") !== (buildMode === "enhanced")) { edit({ buildMode: value }); return; }
    show({ buildMode: value });
    if (session.cache) session.remember({ buildMode: value });
  }

  async function startSearch(kind: AuctionGearRunPolicy["kind"] = buildMode === "quick" ? "quick" : "full") {
    if (invalidRotation || !validBudget || initializing || session.active || discovered?.activeJob || ownerLookupFailed || session.cache?.cancellationRequested) return;
    try {
      const budgetGold = normalizeAuctionBudgetGold(budget, locale);
      const slots = parseAuctionGearSlots(selectedSlots);
      const ownsScope = session.owner();
      const retirement = invalidate();
      if (retirement && !await retirement) return;
      if (!ownsScope()) return;
      const selectedMode = buildMode === "enhanced" ? "enhanced" : kind;
      show({ buildMode: selectedMode });
      session.remember({ buildMode: selectedMode, orchestration: createAuctionGearRunPolicy(kind) });
      void runAuctionGear(session, { action: "search", enhancementMode: selectedMode === "enhanced" ? "enhanced" : "equipment", characterSlug, budgetGold, selectedSlots: slots, scenario, fightLengthSeconds, targets, compareScenarios, combatPolicy, objective, locale }, "search");
    } catch (reason) {
      const error = reason instanceof Error ? reason.message : "invalid_plan_request";
      if (error === "invalid_equipment_slots") {
        const field = panel.current?.querySelector<HTMLInputElement>('input[name="selectedSlots"]') ?? null;
        revealSettingsField(field); field?.focus();
      }
      show({ transport: { mode: "search", status: "failed", progress: null, error } });
    }
  }

  async function startAssembly() {
    if (!validBudget || !search || !canBuildLoadout || session.cache?.cancellationRequested) return;
    const ownsScope = session.owner();
    if (session.active) {
      if (session.active.mode !== "search") return;
      // Reuse the existing cancellation/retirement barrier: the assembly POST
      // waits until the owned discovery job has been retired on the server.
      if (!await cancel()) return;
    }
    // Cancellation may finish after this keyed character/profile/locale scope was removed.
    if (!ownsScope()) return;
    if (hasRecovery) { retryRecovery(); return; }
    if (retryJob?.mode === "assembly") { reconnect(); return; }
    session.remember({ buildMode, orchestration: createAuctionGearRunPolicy(buildMode === "quick" ? "quick" : "full", "assembly") });
    void runAuctionGear(session, { action: "assemble", searchId: search.searchId, excludedOptionIds: [...excluded], excludedVariantKeys: [...excludedVariantKeys] }, "assembly");
  }

  function continueSearch() {
    if (!validBudget || session.active || session.cache?.cancellationRequested) return;
    const selectedMode = buildMode === "enhanced" ? "enhanced" : "full";
    show({ buildMode: selectedMode });
    if (!search && !hasRecovery) { void startSearch("full"); return; }
    // Full search reuses all owned candidates, exclusions and assembly caches.
    // Resume discovery/comparisons first, even after a quick loadout was shown.
    session.remember({ buildMode: selectedMode, orchestration: { ...(session.cache?.orchestration ?? createAuctionGearRunPolicy("full")), kind: "full", phase: "search" } });
    // Recovery can fail before its owned search DTO reaches this browser.
    // Full continues that identity instead of invalidating/cancelling it.
    if (hasRecovery) retryRecovery();
    else if (search) void runAuctionGear(session, { action: "resume", searchId: search.searchId }, "search");
  }

  async function editParameters() {
    const ownsScope = session.owner();
    editFocusRequested.current = true;
    if (!await cancel() || !ownsScope()) editFocusRequested.current = false;
  }

  async function cancelOwned() {
    const job = discovered?.activeJob;
    if (!job || cancellation) return;
    // Persist only cancellation ownership for a different scope. A reload can
    // retry DELETE, but must never silently poll it as the current character.
    session.remember({ jobId: job.id, clientRequestId: undefined, mode: job.mode, cancellationRequested: true });
    rememberAuctionClientJob(job.scope, job.id);
    editFocusRequested.current = true;
    await cancel();
  }

  function changeExclusions(next: Set<string>, variants = excludedVariantKeys) {
    if (!validBudget || session.active?.mode === "assembly" || cancellation) return;
    const needsCancellation = Boolean(session.active?.mode === "search" || session.recovery || retryJob || hasRecovery);
    if (needsCancellation) void cancel();
    show({ excluded: next, excludedVariantKeys: variants, assembly: null });
    session.remember({ excludedOptionIds: [...next], excludedVariantKeys: [...variants] });
    if (!needsCancellation) show({ retryJob: null, hasRecovery: false, transport: null });
  }

  function setAllowed(optionId: string, value: boolean) {
    const item = search?.items.find(item => item.optionId === optionId);
    if (!item) return;
    const key = auctionGearVariantSelectionKey(item), variants = new Set(excludedVariantKeys), next = new Set(excluded);
    if (value) {
      variants.delete(key);
      for (const option of search?.items ?? []) if (auctionGearVariantSelectionKey(option) === key) next.delete(option.optionId);
    } else variants.add(key);
    suggestionFocusSlot.current = item.slotType;
    changeExclusions(next, variants);
  }

  function excludeLot(auctionId: number) {
    changeExclusions(new Set([...excluded, ...(search?.items ?? []).filter(item => item.auctionId === auctionId).map(item => item.optionId)]));
  }

  function setAllAllowed(value: boolean) {
    const variants = new Set(value ? [] : search?.items.map(auctionGearVariantSelectionKey));
    if (!excluded.size && sameSelection([...variants], [...excludedVariantKeys])) return;
    changeExclusions(new Set(), variants);
  }

  return {
    state, locale, ru: locale === "ru", supported, running, invalidRotation, validBudget, formLocked, selectionLocked, canBuildLoadout, recommendationGroups, policy: session.cache?.orchestration,
    cancel, retryRecovery, reconnect, edit, editBudget, changeObjective, changeBuildMode, startSearch, startAssembly, continueSearch, editParameters, cancelOwned, setAllowed, excludeLot, setAllAllowed,
    selectSlots: (selectedSlots: AuctionGearForm["selectedSlots"]) => show({ selectedSlots }),
    findOwned: () => { if (!cancellation) void findOwnedCalculation(session); },
    openOwned: () => { if (!cancellation && discovered) void openOwnedCalculation(session, discovered); },
  };
}
