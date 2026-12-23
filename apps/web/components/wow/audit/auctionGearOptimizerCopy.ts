import { auctionGearServiceMessage } from "@/lib/wow/auctionGearCopy";
import type { Transport } from "./auctionGearJob";

const messages: Record<string, [ru: string, en: string]> = {
  invalid_budget: ["Введите сумму от 0 до 99 999 999 золота.", "Enter a budget from 0 to 99,999,999 gold."],
  invalid_equipment_slots: ["Выберите хотя бы один слот экипировки.", "Choose at least one equipment slot."],
  session_expired: ["Войдите в Battle.net повторно.", "Sign in to Battle.net again."],
  market_stale: ["Цены аукциона устарели. Повторите расчёт после обновления цен.", "Auction prices are out of date. Retry after the prices update."],
  market_timestamp_unverified: ["Не удалось подтвердить время обновления аукциона.", "The auction update time could not be verified."],
  equipment_constraints_unverified: ["Не хватает данных о надетых вещах.", "Data about your equipped items is incomplete."],
  damage_specialization_required: ["Сравнение DPS доступно для специализаций, наносящих урон.", "DPS comparisons are available for damage specializations."],
  plan_already_running: ["Предыдущий расчёт ещё выполняется.", "Your previous calculation is still running."],
  plan_rate_limited: ["Слишком много запусков. Подождите минуту и продолжите расчёт.", "Too many searches. Wait a minute and continue."],
  plan_waiting_for_quota: ["Ждём очереди…", "Waiting in queue…"],
  plan_timeout: ["Расчёт остановился по лимиту времени. Полный перебор не завершён.", "The calculation reached its time limit before the search finished."],
  plan_queue_full: ["Очередь расчётов заполнена. Повторите позже.", "The calculation queue is full. Try again later."],
  simulation_unavailable: ["Расчёт сейчас недоступен. Повторите позже.", "Calculation is unavailable. Try again later."],
  variant_metadata_worker_upgrade_required: ["Проверка характеристик вещей сейчас недоступна. Повторите позже.", "Item property verification is unavailable. Try again later."],
  variant_resolution_unavailable: ["Не удалось проверить свойства аукционных вещей. Повторите позже.", "Auction item properties could not be verified. Try again later."],
  item_reference_unavailable: ["Не удалось проверить вещи. Повторите позже.", "Items could not be verified. Try again later."],
  plan_not_found: ["Расчёт больше недоступен. Запустите новый поиск.", "The search has expired. Start a new search."],
  search_not_found: ["Список вещей больше недоступен. Запустите новый поиск.", "The item list has expired. Start a new search."],
  search_expired: ["Список вещей устарел. Запустите новый поиск.", "The item list has expired. Start a new search."],
  search_capacity: ["Сейчас выполняется слишком много поисков. Повторите позже.", "Too many searches are active. Try again later."],
  search_not_ready: ["Дождитесь первого результата поиска, затем продолжите расчёт.", "Wait for the first search result before continuing."],
  auction_market_changed: ["Лоты или цены на рынке изменились. Запустите новый поиск.", "Auction lots or prices changed. Start a new search."],
  invalid_auction_selection: ["Выбранные варианты больше недоступны. Запустите новый поиск.", "The selected options are no longer available. Start a new search."],
  character_snapshot_changed: ["Экипировка или таланты изменились. Обновите персонажа и проверьте ротацию.", "Gear or talents changed. Refresh your character and check your rotation."],
  simulation_version_changed: ["Расчёт обновился. Запустите новый поиск.", "Calculations were updated. Start a new search."],
};

export const auctionMessage = (key: string, ru: boolean) => messages[key]?.[ru ? 0 : 1];

export function auctionFailure(error: string | null, ru: boolean) {
  return error ? auctionGearServiceMessage(error, ru) ?? auctionMessage(error, ru) ?? (ru ? "Не удалось завершить расчёт. Повторите попытку." : "The calculation could not finish. Try again.") : "";
}

/** What the running calculation is busy with. */
export function auctionStage(transport: Transport | null, ru: boolean) {
  const t = (r: string, e: string) => ru ? r : e;
  const progress = transport?.progress;
  return transport?.status === "queued" ? t("Расчёт в очереди", "Calculation queued")
    : progress?.phase === "market" ? t("Загружаем цены аукциона", "Loading auction prices")
    : progress?.phase === "catalog" ? t("Проверяем подходящие предметы", "Checking eligible items")
    : progress?.phase === "variants" ? t("Проверяем варианты предметов", "Checking item variants")
    : progress?.phase === "enhancements" ? t("Подбираем камни и чары", "Selecting gems and enchants")
    : progress?.phase === "scenarios" ? t("Сравниваем комплекты в дополнительных боях", "Comparing loadouts in additional encounters")
    : transport?.mode === "assembly" ? t("Сравниваем комплекты", "Comparing loadouts")
    : progress ? t("Сравниваем замены по DPS", "Comparing replacement DPS") : t("Готовим поиск", "Preparing search");
}
