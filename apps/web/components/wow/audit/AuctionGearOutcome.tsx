import { AlertTriangle } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { auctionGearCoverageReasons } from "@/lib/wow/auctionGearCoverage";
import { auctionGearVariantSelectionKey } from "@/lib/wow/auctionGearExclusions";
import { getAuctionGearRecommendations } from "@/lib/wow/auctionGearRecommendations";
import { AuctionExclusions } from "./AuctionExclusions";
import { AuctionGearFeedback } from "./AuctionGearFeedback";
import type { SearchResult } from "./auctionGearJob";
import { AuctionGearResult } from "./AuctionGearResult";
import { AuctionGearSuggestions } from "./AuctionGearSuggestions";
import type { AuctionGear } from "./useAuctionGear";
import styles from "./auctionGearOptimizer.module.css";
import tools from "./characterTools.module.css";

/** What was found: the loadout with its shopping list, the options behind it and single upgrades by slot. */
export function AuctionGearOutcome({ gear, search, characterSlug, snapshotKey, waitingForMarket, slotName }: {
  gear: AuctionGear; search: SearchResult; characterSlug: string; snapshotKey: string; waitingForMarket: boolean; slotName: (slot: string) => string;
}) {
  const { locale, ru, running, formLocked, validBudget, selectionLocked, canBuildLoadout, recommendationGroups } = gear;
  const { marketStale, assembly, assemblyStale, excluded, excludedVariantKeys, transport, cancellation } = gear.state;
  const t = (r: string, e: string) => ru ? r : e;
  const excludedUpgrades = getAuctionGearRecommendations(search.items).some(item => excluded.has(item.optionId) || excludedVariantKeys.has(auctionGearVariantSelectionKey(item)));
  const incompleteData = auctionGearCoverageReasons(search.coverage, search.dataComplete, locale).length > 0;
  const discoveryIncomplete = search.discoveryComplete === false || search.discoveryComplete === undefined && search.searchLimited;
  return <div className={styles.searchResult} data-auction-search-result data-auction-market={search.market.realm}>
      {marketStale && !assembly ? <p className={tools.status}><AlertTriangle aria-hidden="true" />{t("Цены могли измениться — запустите новый поиск.", "Prices may have changed — run a new search.")}</p> : null}
        <section id="auction-assembly" tabIndex={-1} className={styles.assembly} aria-label={t("Результат подбора", "Selection result")} data-auction-assembly>
          {!assembly || running && transport?.mode === "assembly" && !cancellation || !running && (assemblyStale || marketStale) ? <div className={tools.head}>
            {!assembly ? <h4 className={tools.subtitle} id="auction-assembly-title">{t("Комплект", "Loadout")}</h4> : null}
            <div className={tools.actions}>
              {!cancellation && running && transport?.mode === "assembly" ? <button className={tools.quiet} type="button" onClick={gear.cancel}>{t("Отменить сборку", "Cancel assembly")}</button> : null}
              {!running && (!assembly || assemblyStale || marketStale) ? <button className={tools.quiet} type="button" disabled={selectionLocked || !canBuildLoadout} aria-describedby={!validBudget ? "auction-budget-error" : !canBuildLoadout ? "auction-assembly-disabled-reason" : undefined} onClick={gear.startAssembly}>{assembly ? t("Обновить и пересобрать сет", "Refresh and rebuild loadout") : t("Собрать комплект", "Build loadout")}</button> : null}
            </div>
          </div> : null}
          {!canBuildLoadout ? <p id="auction-assembly-disabled-reason" data-assembly-disabled-reason className={tools.status}>{search.items.length ? t("Все варианты исключены.", "All options are excluded.") : search.searchComplete && !running ? t("Вариантов для сборки не найдено. Измените бюджет или слоты экипировки.", "No options found for a loadout. Change your budget or equipment slots.") : t("Вариантов для сборки пока нет.", "No options to build from yet.")}</p> : null}
          <AuctionGearFeedback gear={gear} mode="assembly" />
          {waitingForMarket && search.enhancementMode === "enhanced" && running ? <p role="status" className={styles.note}>{search.discoveryComplete
            ? t("Рынок проверен. Сравниваем комплекты, камни и чары.", "Market scanned. Comparing loadouts, gems and enchants.")
            : t("Проверяем рынок. Покупки появятся после проверки комплектов.", "Scanning the market. Purchases will appear after loadout verification.")}</p> : null}
          {!waitingForMarket && assembly ? <details className={styles.disclosure} data-auction-loadout-details open={assembly.enhancementMode === "enhanced"}>
            <summary>{t("Комплект и список покупок", "Loadout and shopping list")}</summary>
            <AuctionGearResult characterSlug={characterSlug} snapshotKey={snapshotKey} assembly={assembly} locale={locale} stale={assemblyStale} selectionLocked={selectionLocked} onExcludeLot={gear.excludeLot} />
          </details> : null}
          {!waitingForMarket ? <div className={styles.manage}>
          {search.items.length ? <details className={styles.disclosure}><summary>{t("Настроить варианты для сета", "Loadout options")}</summary>
            <div className={tools.actions}>{assembly && !running && !assemblyStale && !marketStale ? <button className={tools.quiet} type="button" disabled={selectionLocked || !canBuildLoadout} onClick={gear.startAssembly}>{assembly.exhaustiveComplete ? t("Обновить и пересобрать сет", "Refresh and rebuild loadout") : t("Продолжить сборку сета", "Continue loadout assembly")}</button> : null}<button className={tools.quiet} type="button" disabled={selectionLocked} onClick={() => gear.setAllAllowed(true)}>{t("Разрешить все варианты", "Allow all options")}</button><button className={tools.quiet} type="button" disabled={selectionLocked} onClick={() => gear.setAllAllowed(false)}>{t("Исключить все варианты", "Exclude all options")}</button></div>
          </details> : null}
          <AuctionExclusions items={search.items} excluded={excluded} excludedVariantKeys={excludedVariantKeys} locale={locale} locked={selectionLocked} onRestore={optionId => gear.setAllowed(optionId, true)} />
          </div> : null}
        </section>
      <div className={tools.actions}><button type="button" className={tools.quiet} disabled={formLocked || !validBudget} onClick={gear.continueSearch}>{t("Искать дальше", "Search further")}</button>{!search.searchComplete && search.pendingItems > 0 && !running && !cancellation ? <span className={tools.status}>{t("Осталось сравнить", "Left to compare")}: {formatNumber(search.pendingItems, locale, 2)}</span> : null}</div>
      {!waitingForMarket && !assembly?.marketFinalized ? <details className={styles.disclosure} data-auction-single-options><summary>{t("Отдельные улучшения по слотам", "Individual slot upgrades")}</summary>
      {recommendationGroups.length
        ? <AuctionGearSuggestions groups={recommendationGroups} locale={locale} excluded={excluded} excludedVariantKeys={excludedVariantKeys} running={selectionLocked} marketStale={marketStale} slotName={slotName} onAllowed={gear.setAllowed} />
        : <p role="status" className={styles.empty}>{excludedUpgrades ? t("Найденные улучшения исключены из подбора.", "The upgrades found are excluded.")
          : !search.searchComplete || search.pendingItems > 0 || discoveryIncomplete
            ? search.items.some(item => item.comparison)
              ? t("Среди проверенных вещей улучшений пока нет.", "No upgrades among the items compared so far.")
              : t("Пока недостаточно данных для сравнения. Нажмите «Искать дальше».", "Not enough comparison data yet. Select “Search further”.")
            : incompleteData ? t("В проверенных вариантах улучшений нет; часть вещей не удалось оценить.", "No upgrades among verified options; some items could not be evaluated.")
              : t("Проверка завершена: отдельных улучшений не найдено.", "Search complete: no single-item upgrades found.")}</p>}
      </details> : null}
    </div>;
}
