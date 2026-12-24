"use client";

import { useStored } from "@/lib/client/stored";
import { parsePullRole, pullRoleStorageKey } from "./pullRoleStorage";

/** One preference for all dungeon pages and locales, with a stable SSR default. */
export const usePullRole = () => useStored(pullRoleStorageKey, parsePullRole);
