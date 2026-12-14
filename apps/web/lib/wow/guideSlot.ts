import { upgradeSlotOrder } from "./upgradePlan";

export function guideSlot(search: string) {
  const value = new URLSearchParams(search).get("lootSlot");
  return upgradeSlotOrder.find(slot => slot === value);
}
