export type CatalogSymbol =
  | "#ic-bag" | "#ic-gem" | "#ic-spark" | "#ic-star" | "#ic-sword" | "#ic-shield"
  | "#ic-skull" | "#ic-map" | "#ic-hammer" | "#ic-scroll" | "#ic-book" | "#ic-database";

/** Symbol of each record type, for places that know the type but not the API registry (search results). */
export const TYPE_SYMBOLS: Record<string, CatalogSymbol> = {
  item: "#ic-bag", gem: "#ic-gem", enchantment: "#ic-spark", item_set: "#ic-star", food: "#ic-bag", flask: "#ic-bag", potion: "#ic-bag",
  spell: "#ic-spark", class: "#ic-sword", specialization: "#ic-sword", talent: "#ic-sword", pvp_talent: "#ic-sword", talent_tree: "#ic-sword",
  instance: "#ic-shield", encounter: "#ic-skull", profession: "#ic-hammer", recipe: "#ic-scroll", creature: "#ic-skull",
  quest_reward_package: "#ic-bag", quest: "#ic-scroll", map: "#ic-map", ui_map: "#ic-map", area: "#ic-map", faction: "#ic-shield",
  currency: "#ic-gem", mount: "#ic-shield", battle_pet: "#ic-star", toy: "#ic-star", transmog_set: "#ic-star", achievement: "#ic-gem", season: "#ic-map",
};
