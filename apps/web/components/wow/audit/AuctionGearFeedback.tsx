import { AlertTriangle } from "lucide-react";
import type { Mode } from "./auctionGearJob";
import { auctionFailure } from "./auctionGearOptimizerCopy";
import type { AuctionGear } from "./useAuctionGear";
import tools from "./characterTools.module.css";

/** How the last search or assembly ended, and what the reader can do about it. */
export function AuctionGearFeedback({ gear, mode }: { gear: AuctionGear; mode: Mode }) {
  const { ru, formLocked, validBudget } = gear;
  const { transport, search, cancellation, retryJob, hasRecovery } = gear.state;
  const t = (r: string, e: string) => ru ? r : e;
  if (transport?.mode !== mode) return null;
  return <>
    {transport.status === "failed" ? <p role="alert" className={tools.alert}><AlertTriangle aria-hidden="true" />{auctionFailure(transport.error, ru)}</p> : null}
    {transport.status === "cancelled" ? <p role="status" className={tools.status}>{search ? t("Расчёт остановлен.", "Calculation stopped.") : t("Поиск отменён.", "Search cancelled.")}</p> : null}
    {transport.status === "failed" && cancellation === "failed" ? <button type="button" className={tools.quiet} onClick={() => void gear.cancel()}>{t("Повторить отмену", "Retry cancellation")}</button> : null}
    {transport.status === "failed" && !cancellation && retryJob ? <button type="button" className={tools.quiet} disabled={!validBudget} onClick={gear.reconnect}>{t("Повторить подключение", "Reconnect to calculation")}</button> : null}
    {transport.status === "failed" && !cancellation && !retryJob && hasRecovery ? <button type="button" className={tools.quiet} disabled={!validBudget} onClick={gear.retryRecovery}>{t("Повторить восстановление", "Retry recovery")}</button> : null}
    {transport.status === "failed" && !search && !cancellation && !retryJob && hasRecovery ? <button type="button" className={tools.quiet} disabled={formLocked || !validBudget} onClick={gear.continueSearch}>{t("Искать дальше", "Search further")}</button> : null}
  </>;
}
