"use client";
import { BookOpen, Database, Gem, Hammer, Map, ScrollText, Shield, ShoppingBag, Skull, Sparkles, Star, Sword } from "lucide-react";
import type { CatalogSymbol } from "./typeSymbols";

/** Catalog icon symbols (the API's `iconSymbol`, e.g. "#ic-bag") drawn as inline Lucide icons, so they render without the page sprite. */
const GLYPHS = {
  "#ic-bag": ShoppingBag, "#ic-gem": Gem, "#ic-spark": Sparkles, "#ic-star": Star, "#ic-sword": Sword, "#ic-shield": Shield,
  "#ic-skull": Skull, "#ic-map": Map, "#ic-hammer": Hammer, "#ic-scroll": ScrollText, "#ic-book": BookOpen, "#ic-database": Database,
} as const satisfies Record<CatalogSymbol, unknown>;

/** A client component so that a list sends the symbol's name, not its drawing, with every row. */
export function CatalogGlyph({ symbol, className }: { symbol?: string; className?: string }) {
  const Icon = GLYPHS[(symbol ?? "") as CatalogSymbol] ?? Gem;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.5} />;
}
