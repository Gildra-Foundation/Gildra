"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { BattleNetCharacter, BattleNetRegion } from "@/lib/wow/battleNetCharacters";
import type { RosterError } from "./CharacterRoster";
import { rosterUrl } from "./rosterUrl";
import type { RosterCopy } from "./characterCopy";

type RegionResult = { region: BattleNetRegion; characters: BattleNetCharacter[]; status: number };
const Roster = dynamic(() => import("./CharacterRoster").then((module) => module.CharacterRoster));

// Start the account request while the signed-in UI chunk downloads. Keep
// account data inside this mount so signing out cannot leave a shared cache.
export function CharacterRosterLazy({ locale, copy, pendingRegions }: {
  locale: "en" | "ru";
  copy: RosterCopy;
  pendingRegions: BattleNetRegion[];
}) {
  const [result, setResult] = useState<{ characters: BattleNetCharacter[]; error?: RosterError; search?: string }>();
  // Server refreshes can pass an equivalent array with a new identity.
  const region = pendingRegions[0];
  const url = rosterUrl(pendingRegions, locale);
  useEffect(() => {
    if (!region) return;
    const controller = new AbortController();
    fetch(url, { cache: "no-store", signal: controller.signal })
      .then(async (response): Promise<RegionResult[]> => {
        const payload = await response.json() as { regions?: RegionResult[] };
        if (!response.ok) return [{ region, characters: [], status: response.status }];
        return Array.isArray(payload.regions) ? payload.regions : [];
      })
      .catch((): RegionResult[] => [{ region, characters: [], status: 503 }])
      .then((results) => {
        if (controller.signal.aborted) return;
        const received = results.flatMap((result) => result.characters);
        const characters = Array.from(new Map(received.map(character =>
          [`${character.region}:${character.accountId}:${character.id}`, character] as const,
        )).values());
        const statuses = results.map(result => result.status);
        if (characters.length || statuses.every(status => status === 200)) {
          setResult({ characters, search: window.location.search });
          return;
        }
        const error = statuses.includes(429) ? "rate-limited" : statuses.includes(403) ? "forbidden" : statuses.includes(401) ? "expired" : "unavailable";
        setResult({ characters, error });
      });
    return () => controller.abort();
  }, [url, region]);

  return <Roster locale={locale} copy={copy} search={result?.search} characters={result?.characters ?? []} error={result?.error} loading={!result && pendingRegions.length > 0} />;
}
