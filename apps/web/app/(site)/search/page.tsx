import { compactQuery, searchTooLong } from "@/lib/platform/catalog/searchQuery";
import { libraryProduct } from "@/lib/library/product";
import type { Metadata } from "next";
import { pairedAlternates } from "@/lib/seo/metadata";
import { SearchPage } from "@/components/platform/search/SearchPage";
import { searchCatalogGame } from "@/lib/platform/catalog/repository";
import { searchCursor } from "@/components/platform/search/searchList";
import { catalogGames, isCatalogGame, searchPageSize, type CatalogGameId, type SearchKind } from "@/lib/platform/catalog/types";

// Result pages are endless query variants: kept out of the index, links still followed.
export const metadata: Metadata = {
  title: "Search — WowArcana",
  description: "Search the WowArcana World of Warcraft library: items, spells, quests, NPCs and collections.",
  alternates: pairedAlternates("en", "/search"),
  robots: { index: false, follow: true },
};

type Params = { product?: string; q?: string; type?: string; game?: string | string[]; cursor?: string | string[] };

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query = compactQuery(Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "");
  const product = libraryProduct(params.product) ?? "wow";
  const cursor = searchCursor(params.cursor);
  const kind: SearchKind = params.type === "characters" || params.type === "items" ? params.type : "all";
  const rawGames = Array.isArray(params.game) ? params.game : params.game ? [params.game] : [];
  const selectedGames = rawGames.filter(isCatalogGame).filter((id) => catalogGames.find((game) => game.id === id)?.available) as CatalogGameId[];
  const games = selectedGames.length ? selectedGames : catalogGames.filter((game) => game.available).map((game) => game.id);
  // Without a query the page shows an empty state, not sample records.
  const results = !query || searchTooLong(query) ? [] : games.map((gameId) => ({
    gameId,
    // The first page asks the catalog to count every match; a later page (the address without JavaScript) only continues.
    result: searchCatalogGame({ gameId, kind, query, product, locale: "en_US", limitPerGame: searchPageSize, ...(cursor ? { cursor } : { includeTotal: true }) }),
  }));
  return <SearchPage product={product} lang="en" query={query} kind={kind} selectedGames={games} results={results} cursor={cursor} />;
}
