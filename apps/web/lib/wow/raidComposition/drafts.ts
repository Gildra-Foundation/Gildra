import { decodeRoster, encodeRoster, isRaidSize, resizeRoster, type RaidSize, type Roster } from "./model";

type Drafts = { size: RaidSize; roster: Roster; other?: Roster };
const opposite = (size: RaidSize) => size === "flex" ? "mythic" : "flex";

// Seed each size only once. Resizing is lossy when a full flex raid is viewed as Mythic.
export function switchDraft(current: Drafts, size: RaidSize): Drafts {
  if (size === current.size) return current;
  return { size, roster: current.other ?? resizeRoster(current.roster, size), other: current.roster };
}

export function storeDrafts({ size, roster, other }: Drafts) {
  return { size, r: encodeRoster(roster), other: other && encodeRoster(other) };
}

// A bare URL restores the visitor's drafts. A dash is an explicit empty slot
// and keeps an empty shared roster distinct even if empty query values are removed.
export function rosterLinkCode(roster: Roster) {
  return encodeRoster(roster) || "-";
}

export function readDrafts(params: URLSearchParams, saved: unknown): Drafts {
  const local = saved as { size?: string; r?: unknown; other?: unknown } | null;
  const localSize = isRaidSize(local?.size) ? local.size : "mythic";
  const drafts: Drafts = {
    size: localSize,
    roster: decodeRoster(typeof local?.r === "string" ? local.r : "", localSize),
    other: typeof local?.other === "string" ? decodeRoster(local.other, opposite(localSize)) : undefined,
  };
  if (!params.has("r") && !params.has("size")) return drafts;
  const size = params.get("size") === "flex" ? "flex" : "mythic";
  // A shared URL only owns the visible difficulty. An empty browser has no prior draft to restore.
  const other = size === localSize ? drafts.other : typeof local?.r === "string" ? drafts.roster : undefined;
  return { size, roster: decodeRoster(params.get("r") ?? "", size), other };
}

// Loading the link (including a link to another difficulty) must not adopt it
// as this browser's draft. A reload of our own current address stays editable.
export function previewRoster(drafts: Drafts, saved: unknown) {
  const local = readDrafts(new URLSearchParams(), saved);
  return Boolean((local.roster.some(Boolean) || local.other?.some(Boolean))
    && (local.size !== drafts.size || encodeRoster(local.roster) !== encodeRoster(drafts.roster)));
}

// Each tab keeps its open difficulty. The browser owns the latest pair of drafts.
export function currentDraft(size: RaidSize, saved: unknown) {
  return switchDraft(readDrafts(new URLSearchParams(), saved), size);
}

// A suspended tab may act before receiving the storage event. In that case
// do not silently replace a newer draft, even if the change was a clear.
export function mergeDraft(previous: Drafts, next: Drafts, saved: unknown, adopt = false): Drafts | null {
  const latest = currentDraft(next.size, saved);
  const original = switchDraft(previous, next.size);
  if (!adopt && encodeRoster(original.roster) !== encodeRoster(latest.roster)) return null;
  return { ...next, other: latest.other };
}
