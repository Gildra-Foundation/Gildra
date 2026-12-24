import { AlertTriangle, Search } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { AtlasValyroSelect } from "@gildra/atlas-ui/AtlasValyroSelect";
import { AuctionProgress } from "@/components/wow/shared/AuctionProgress";
import { parseAuctionGearEncounter, type AuctionGearEncounter } from "@/lib/wow/auctionGearScenarios";
import { supportedPolicy } from "@/lib/wow/gear/combatPolicy";
import { CombatEditor, DurationPresets } from "../shared/combat/CombatEditor";
import { sameSelection } from "./auctionGearJob";
import { auctionFailure, auctionMessage, auctionStage } from "./auctionGearOptimizerCopy";
import { UpgradeOverview } from "./UpgradeOverview";
import { revealSettingsField, type AuctionGear, type AuctionGearProps } from "./useAuctionGear";
import styles from "./auctionGearOptimizer.module.css";
import tools from "./characterTools.module.css";

/** What to look for: goal, budget, fight, slots and rotation, with the progress of the running search. */
export function AuctionGearForm({ gear, characterSlug, specializationSlug, snapshot, request, waitingForMarket }: { gear: AuctionGear; waitingForMarket: boolean }
  & Pick<AuctionGearProps, "characterSlug" | "specializationSlug" | "snapshot" | "request">) {
  const { locale, ru, running, formLocked, validBudget, invalidRotation, recommendationGroups, edit } = gear;
  const { budget, buildMode, objective, scenario, selectedSlots, combatPolicy, fightLengthSeconds, targets, compareScenarios,
    search, marketStale, assembly, assemblyStale, transport, cancellation, restoredSnapshot, measured } = gear.state;
  const t = (r: string, e: string) => ru ? r : e;
  const progress = transport?.progress;
  const waiting = ["plan_reconnecting", "plan_cancelling", "plan_waiting_for_quota"].includes(transport?.error ?? "");
  const counted = !waiting && progress && progress.total > 0 && ["catalog", "variants", "scenarios"].includes(progress.phase) ? progress : null;
  return <form className={styles.form} onSubmit={event => { event.preventDefault(); void gear.startSearch(); }} onInvalidCapture={event => {
      revealSettingsField(event.target as HTMLElement);
    }}>
      <fieldset className={styles.slotFieldset} disabled={formLocked} data-auction-build-modes>
        <AtlasHidden as="legend" id="auction-build-mode-label">{t("Режим подбора", "Selection mode")}</AtlasHidden>
        <AtlasSegmented className={styles.buildModeControl} aria-labelledby="auction-build-mode-label" aria-describedby={buildMode === "quick" ? undefined : "auction-build-mode-help"} value={buildMode} disabled={formLocked} options={[
          { value: "quick", label: <span data-auction-build-mode="quick">{t("Быстрый", "Quick")}</span> },
          { value: "full", label: <span data-auction-build-mode="full">{t("Полный", "Full")}</span> },
          { value: "enhanced", label: <span data-auction-build-mode="enhanced">{t("С камнями и чарами", "With gems and enchants")}</span> },
        ]} onValueChange={gear.changeBuildMode} />
        {buildMode !== "quick" ? <p id="auction-build-mode-help" className={styles.note}>
          {buildMode === "enhanced" ? t("Камни и чары входят в бюджет. ", "Gems and enchants count toward your budget. ") : null}
          {t("Расчёт до 6 часов. Вкладку можно закрыть. Результат хранится 30 минут.", "Up to 6 hours. You can close this tab. Results are saved for 30 minutes.")}
        </p> : null}
        {restoredSnapshot ? <p className={styles.note} data-auction-restored-snapshot>{t("Восстановлен расчёт по сохранённой экипировке. После её изменения запустите новый подбор.", "Restored a calculation for the saved equipment. Start a new selection if your gear has changed.")}</p> : null}
      </fieldset>
      <div className={tools.fields}>
        <label className={tools.field}>{t("Бюджет, золото", "Budget, gold")}<input name="budgetGold" inputMode="decimal" value={budget} onChange={event => gear.editBudget(event.target.value)} disabled={formLocked} required aria-invalid={!validBudget || undefined} aria-describedby={validBudget ? undefined : "auction-budget-error"} /></label>
        <div className={tools.field}>
          <label htmlFor="auction-encounter">{t("Бой", "Encounter")}</label>
          <AtlasValyroSelect native id="auction-encounter" value={scenario} disabled={formLocked}
            options={[
              { value: "single-target", label: t("Одна цель", "Single target") },
              { value: "aoe", label: t("Несколько целей", "Multiple targets") },
              { value: "execute", label: t("Жажда крови при 20% здоровья цели", "Bloodlust at 20% health") },
            ]}
            onValueChange={value => {
              const { fightLengthSeconds, targets } = parseAuctionGearEncounter({ scenario: value });
              edit({ scenario: value, fightLengthSeconds, targets });
            }} />
        </div>
        <div className={tools.actions}>
          {running && !cancellation ? <button className={tools.quiet} type="button" onClick={() => void gear.editParameters()}>{t("Изменить параметры", "Change parameters")}</button> : null}
          {!cancellation && running && (transport?.mode === "search" || !search) ? <button className={tools.quiet} type="button" onClick={gear.cancel}>{transport?.mode === "assembly" ? t("Отменить сборку", "Cancel assembly") : t("Отменить поиск", "Cancel search")}</button> : null}
          <AtlasButton className={tools.findGear} variant="primary" type="submit" disabled={formLocked || !validBudget || !selectedSlots.length || invalidRotation} icon={<Search aria-hidden="true" />}>{running ? t("Подбираем улучшения…", "Finding upgrades…") : buildMode === "quick" ? t("Найти вещи", "Find gear") : buildMode === "full" ? t("Запустить полный поиск", "Run full search") : t("Подобрать комплект", "Find a loadout")}</AtlasButton>
        </div>
      </div>
      {running && <AuctionProgress label={waiting ? auctionFailure(transport?.error ?? null, ru) : auctionStage(transport, ru)} counted={counted} locale={locale}
        stageKey={`${transport?.mode}-${progress?.phase}-${gear.policy?.searchTurns}-${gear.policy?.assemblyTurns}`} />}
      {running && search && assembly && !assemblyStale && !assembly.exhaustiveComplete && transport?.mode === "assembly" ?
        <p className={styles.note}>{t("Проверено сочетаний", "Combinations checked")}: {assembly.combinationsChecked.toLocaleString(locale)}.{" "}
          {t("Вариантов до проверки бюджета и совместимости", "Combinations before budget and compatibility checks")}: {BigInt(assembly.combinationCount).toLocaleString(locale)}.{" "}
          <a href="#auction-assembly">{t("Посмотреть текущий комплект", "View current loadout")}</a></p> : null}
      <fieldset className={styles.slotFieldset} disabled={formLocked} data-auction-objective>
        <AtlasHidden as="legend" id="auction-objective-label">{t("Цель подбора", "Selection objective")}</AtlasHidden>
        <AtlasSegmented className={styles.buildModeControl} aria-labelledby="auction-objective-label" value={objective} disabled={formLocked} options={[
          { value: "value", label: t("Цена / прирост", "Cost / DPS gain") },
          { value: "dps", label: t("Макс. DPS", "Max DPS") },
        ]} onValueChange={gear.changeObjective} />
        <input type="hidden" name="objective" value={objective} />
      </fieldset>
      <UpgradeOverview request={request} snapshot={snapshot} selected={selectedSlots} disabled={formLocked} ru={ru} objective={objective}
        auction={waitingForMarket || marketStale || !validBudget || search?.enhancementMode === "enhanced" ? null : search ? recommendationGroups : measured?.groups}
        onChange={next => { if (!sameSelection(selectedSlots, next)) edit({ selectedSlots: next }); }} />
      {supportedPolicy("retail",specializationSlug)&&<CombatEditor unavailable={snapshot?.unavailableRotationButtons} spec={specializationSlug} edition="retail" character={characterSlug} signedIn ru={ru} locked={formLocked}
        combatPolicy={combatPolicy} encounter={{scenario:scenario as AuctionGearEncounter["scenario"],fightLengthSeconds,targets}}
        onChange={next=>edit({...next.encounter,combatPolicy:next.combatPolicy})}/>}
      <details className={styles.disclosure} data-auction-advanced-settings><summary>{t("Дополнительные настройки", "Advanced settings")}</summary>
      <div className={styles.advancedSettingsContent}>
        <fieldset disabled={formLocked} className={styles.slotFieldset}>
          <DurationPresets ru={ru} value={fightLengthSeconds} set={n=>edit({fightLengthSeconds:n})}/>
        </fieldset>
        <div className={tools.fields}>
        <label className={tools.field}>{t("Длительность, с", "Duration, seconds")}<input type="number" min={30} max={600} step={1} value={fightLengthSeconds} disabled={formLocked} onChange={event => edit({ fightLengthSeconds: Number(event.target.value) })} required /></label>
        <label className={tools.field}>{t("Цели", "Targets")}<input type="number" min={1} max={scenario === "aoe" ? 8 : 1} step={1} value={targets} disabled={formLocked || scenario !== "aoe"} onChange={event => edit({ targets: Number(event.target.value) })} required /></label>
        </div>
      <fieldset className={styles.slotFieldset} disabled={formLocked}><legend>{t("Сравнить комплект в других боях", "Compare the loadout in other encounters")}</legend>
        <div className={styles.slots}>{(["single-target", "aoe", "execute"] as const).map(value => <label key={value}><input type="checkbox" checked={compareScenarios.some(e => e.scenario === value)} onChange={event => edit({
          compareScenarios: event.target.checked ? [...compareScenarios, parseAuctionGearEncounter({ scenario: value })] : compareScenarios.filter(e => e.scenario !== value),
        })} /><span>{value === "aoe" ? t("5 целей · 60 с", "5 targets · 60 s") : value === "execute" ? t("1 цель · 90 с", "1 target · 90 s") : t("1 цель · 120 с", "1 target · 120 s")}</span></label>)}</div>
      </fieldset>
      </div></details>
      {!validBudget ? <p id="auction-budget-error" role="alert" className={tools.alert}><AlertTriangle aria-hidden="true" />{auctionMessage("invalid_budget", ru)}</p> : null}
    </form>;
}
