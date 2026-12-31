type Level = string | number;
type LibraryBounds = {
  minLevel?: Level; maxLevel?: Level;
  minRequiredLevel?: Level; maxRequiredLevel?: Level;
};

export function reversedBounds(from?: Level, to?: Level) {
  return Boolean(String(from ?? "").trim() && String(to ?? "").trim() && Number(from) > Number(to));
}

export function invalidLibraryBounds(filters: LibraryBounds) {
  return reversedBounds(filters.minLevel, filters.maxLevel)
    || reversedBounds(filters.minRequiredLevel, filters.maxRequiredLevel);
}

export function levelInterval(from: string, to: string) {
  if (!from) return to ? `≤ ${to}` : "";
  return to ? (from === to ? from : `${from}–${to}`) : `≥ ${from}`;
}
