import { readStoredJson, writeStoredJson } from "@/lib/client/stored";
import { foreverWireSlots } from "@/lib/wow/gear/slots";

type Search = {
  id: string;
  source?: string;
  locations?: string[];
  slots?: number[];
};

type Reference = { id: string; slots: number[] };
const storageKey = (slug: string) => "forever:finder:v1:" + slug;

/** Raid and dungeon guides share the historical "dungeon" query parameter. */
export function pickerLocations(locations: readonly {id: string; count: number}[] | undefined, requested: string | null) {
  const availableIds = new Set(locations?.filter(location => location.count > 0).map(location => location.id));
  const guide = requested && availableIds.has(requested) ? requested : null;
  return { availableIds, guide };
}

export function validSlots(values: unknown): values is number[] {
  return Array.isArray(values) && values.length > 0 && values.length <= foreverWireSlots.length &&
    values.every(i => Number.isInteger(i) && i >= 0 && i < foreverWireSlots.length) &&
    new Set(values).size === values.length;
}

// Queued jobs have no search metadata until the first worker checkpoint.
// Keep only a tab-local pointer and slot indices. The server verifies ownership on every read.
export function rememberSearch(slug: string, id: string, slots: number[], heroKey?:string) {
  writeStoredJson(storageKey(heroKey ?? "latest"), { id, slots }, "session");
  if (slug) writeStoredJson(storageKey(slug), { id, slots }, "session");
}

function reference(slug: string): Reference | undefined {
  const saved = readStoredJson(storageKey(slug), "session") as Reference | null;
  if (typeof saved?.id === "string" && /^[a-f0-9]{32}$/.test(saved.id) && validSlots(saved.slots)) return saved;
}

export async function restoreSearch<T extends Search>(
  latest: string | undefined, guide: string | null, read: (id: string) => Promise<T | null>, heroKey?:string,
) {
  const saved = reference(heroKey ?? guide ?? "latest");
  if (heroKey) latest = saved?.id;
  if (!latest) return;
  for (const id of new Set([latest, guide ? saved?.id : undefined])) {
    if (!id) continue;
    const job = await read(id);
    if (!job || job.id !== id) continue;
    const local = saved?.id === id ? saved : undefined;
    if (guide) {
      const match = (job.source === "loot" || job.source === "combined") && job.locations?.includes(guide);
      if (!match && (job.source || !local)) continue;
    }
    return { job, slots: validSlots(job.slots) ? job.slots : local?.slots };
  }
}
