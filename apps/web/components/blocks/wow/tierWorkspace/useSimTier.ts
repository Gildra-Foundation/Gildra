"use client";

import { useRequest } from "@/lib/client/useRequest";
import type { SimTierResponse } from "./simTierRows";

/** Data of the sim source tab (mythistone.com's simulated damage by target count and gear set), asked for once per page life. */
export const useSimTier = (enabled: boolean) => useRequest<SimTierResponse>(enabled ? "/v1/meta/wow/tier-list/sim" : null, { cacheMs: Infinity });
