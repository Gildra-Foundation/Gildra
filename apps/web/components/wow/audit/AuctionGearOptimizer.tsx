"use client";

import { useRef } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { auctionRotationReading } from "@/lib/wow/auctionGearResult";
import { parseAuctionGearEncounter } from "@/lib/wow/auctionGearScenarios";
import { supportedPolicy } from "@/lib/wow/gear/combatPolicy";
import { CombatComparison } from "../shared/combat/CombatComparison";
import { formatGold } from "./auctionFormat";
import { AuctionGearFeedback } from "./AuctionGearFeedback";
import { AuctionGearForm } from "./AuctionGearForm";
import { auctionMessage } from "./auctionGearOptimizerCopy";
import { AuctionGearOutcome } from "./AuctionGearOutcome";
import { upgradeSlotName } from "./characterUpgradesCopy";
import { UpgradeOverview } from "./UpgradeOverview";
import { useAuctionGear, type AuctionGearProps } from "./useAuctionGear";
import styles from "./auctionGearOptimizer.module.css";
import tools from "./characterTools.module.css";

export function AuctionGearOptimizer(props: AuctionGearProps) {
  return <AuctionGearOptimizerContent key={`${props.characterSlug}:${props.snapshotKey}:${props.specializationSlug}:${props.localePrefix ?? "/ru"}`} {...props} />;
}

function AuctionGearOptimizerContent(props: AuctionGearProps) {
  const { characterSlug, snapshotKey, specializationSlug, snapshot, request } = props;
  const panel = useRef<HTMLElement>(null);
  const gear = useAuctionGear(props, panel);
  const { locale, ru, running, supported } = gear;
  const { search, assembly, assemblyStale, excluded, excludedVariantKeys, selectedSlots, cancellation, discovered, ownerLookupFailed } = gear.state;
  const t = (r: string, e: string) => ru ? r : e;
  const slotName = (slot: string) => upgradeSlotName(slot, ru);
  const waitingForMarket = running || (search?.enhancementMode === "enhanced" &&
    (!assembly?.marketFinalized && !assembly?.exhaustiveComplete || search.discoveryComplete !== true));
  const sameScope = discovered?.activeJob ? discovered.activeJob.scope.characterSlug === characterSlug && discovered.activeJob.scope.locale === locale : false;

  return <section ref={panel} className={`${tools.tool} ${styles.panel}`} aria-label={t("Улучшения с аукциона", "Auction House upgrades")} data-auction-gear data-auction-run-kind={gear.policy?.kind ?? "quick"}>
    {discovered?.activeJob ? <div className={styles.recovery} data-auction-owned-recovery>
      <p role="status" className={tools.status}>{t("У вас есть незавершённый расчёт", "You have an unfinished calculation")}{discovered.formIntent ? ` · ${formatGold(Number(discovered.formIntent.budgetGold) * 10000, locale)}` : ""}</p>
      <div className={tools.actions}>{discovered.formIntent && sameScope ? <AtlasButton className={tools.findGear} variant="primary" type="button" disabled={running || Boolean(cancellation)} onClick={gear.openOwned}>{t("Открыть расчёт", "Open calculation")}</AtlasButton> : null}
      {!cancellation ? <button type="button" className={tools.quiet} disabled={running} onClick={() => void gear.cancelOwned()}>{t("Отменить и изменить параметры", "Cancel and change parameters")}</button> : null}</div>
    </div> : null}
    {ownerLookupFailed && !discovered?.activeJob ? <button type="button" className={tools.quiet} disabled={running || Boolean(cancellation)} onClick={gear.findOwned}>{t("Найти активный расчёт", "Find active calculation")}</button> : null}
    {!supported ? <><p className={tools.status}>{auctionMessage("damage_specialization_required", ru)}</p>
      <UpgradeOverview request={request} snapshot={snapshot} selected={selectedSlots} disabled ru={ru} onChange={gear.selectSlots} /></> : <AuctionGearForm {...{ gear, characterSlug, specializationSlug, snapshot, request, waitingForMarket }} />}
    <AuctionGearFeedback gear={gear} mode="search" />
    {!search ? <AuctionGearFeedback gear={gear} mode="assembly" /> : null}
    {supportedPolicy("retail",specializationSlug)&&<CombatComparison slotName={slotName} edition="retail" ru={ru} result={assembly&&!running&&!assemblyStale?{
      jobId:assembly.replayId,scope:JSON.stringify([assembly.profileFingerprint,assembly.engine,assembly.budgetCopper,assembly.selectedSlots,assembly.objective,assembly.enhancementMode,
        [...excluded].sort(),[...excludedVariantKeys].sort()]),market:assembly.market.snapshotId,
      policy:assembly.combatPolicy,encounter:parseAuctionGearEncounter({...assembly,combatPolicy:undefined}),
      ...auctionRotationReading(assembly)
    }:undefined}/>}
    {search ? <AuctionGearOutcome {...{ gear, search, characterSlug, snapshotKey, waitingForMarket, slotName }} /> : null}
  </section>;
}
