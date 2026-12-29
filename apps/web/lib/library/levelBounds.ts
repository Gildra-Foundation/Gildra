type LibraryBounds = {
  minLevel?: string; maxLevel?: string;
  minRequiredLevel?: string; maxRequiredLevel?: string;
};

export function reversedBounds(from?: string, to?: string) {
  return Boolean(from?.trim() && to?.trim() && Number(from) > Number(to));
}

export function invalidLibraryBounds(filters: LibraryBounds) {
  return reversedBounds(filters.minLevel, filters.maxLevel)
    || reversedBounds(filters.minRequiredLevel, filters.maxRequiredLevel);
}
