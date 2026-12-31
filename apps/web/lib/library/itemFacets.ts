/** Armor and weapon subtypes are disjoint. A slot such as off-hand is not a subtype. */
export function incompatibleItemFacets(facets: readonly string[]) {
  return facets.some((path) => path.startsWith("equipment/armor/"))
    && facets.some((path) => path.startsWith("equipment/weapons/"));
}
