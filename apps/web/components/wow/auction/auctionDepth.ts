import type { AuctionLadderStep } from "@/lib/wow/auctionMarketSummary";

/** Keep the part of the ladder a buyer meets: up to 95 % of the units or three times the median, but always include the purchase. */
export function depthWindow(ladder: readonly AuctionLadderStep[], median: number, wanted = 0) {
  const total = ladder.reduce((sum, [, qty]) => sum + qty, 0);
  const steps: AuctionLadderStep[] = [];
  let seen = 0;
  for (const step of ladder) {
    if (steps.length && seen >= wanted && (seen >= total * .95 || step[0] > median * 3)) break;
    steps.push(step); seen += step[1];
  }
  return { steps, units: seen, total };
}

export function priceRows(ladder: readonly AuctionLadderStep[]) {
  let total = 0;
  return ladder.map(([price, qty]) => {
    total += qty;
    return { price, qty, total };
  });
}
