/** Letters and digits a catalog search needs. */
const SEARCH_MIN = 3;
const searchLetters = (text: string) => text.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
/**
 * The search text as the catalog should get it. Quotes, brackets and sentence punctuation are not
 * part of any name's words (the catalog matches words: `Hero (Mythic)` finds what `Hero Mythic`
 * finds), but a query that carries them takes the catalog's slow path: `"fire"` or `a'` run into
 * its ten-second limit and come back as "catalog unavailable". Apostrophes and hyphens stay
 * (Sen'jin, Kel'Thuzad, Two-Handed). A non-numeric query shorter than `SEARCH_MIN` letters or digits is not
 * asked at all: two letters match half the catalog and run into the same limit.
 */
function cleanedSearch(raw: string) {
  return raw
    .replace(/["“”„«»‹›;:!?()[\]{}|\\/*~^=<>+]|--+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tooShort(cleaned: string) {
  return !/^\d+$/.test(cleaned) && searchLetters(cleaned) < SEARCH_MIN;
}

export function searchTooShort(raw: string) {
  return raw.trim() !== "" && tooShort(cleanedSearch(raw));
}

export function catalogSearchQuery(raw: string): string {
  const cleaned = cleanedSearch(raw);
  return tooShort(cleaned) ? "" : cleaned;
}
