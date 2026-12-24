import { cachedJson, cachedNow } from "@/lib/client/request";
import { armoredSlots, classArmor, type ArmorType, type TransmogAppearance, type TransmogClass, type TransmogSetDetail, type TransmogSlot } from "./model";
import { offsetCursor, randomOffset, randomSlots, type Looks } from "./outfit";

type Lang = "ru" | "en";
type Page<T> = { data: T[]; total: number; nextCursor?: string };

const API = "/api/wow/transmog";
const apiLocale = (lang: Lang) => (lang === "ru" ? "ru_RU" : "en_US");
const search = (query: string) => query.trim() ? `&q=${encodeURIComponent(query.trim())}` : "";

export function appearancesUrl(lang: Lang, slot: TransmogSlot, query: string, armor: ArmorType | "all") {
  const filter = armoredSlots.has(slot) && armor !== "all";
  return `${API}/appearances?slot=${slot}&locale=${apiLocale(lang)}&limit=40${search(query)}${filter ? `&armor=${armor}` : ""}`;
}
export const looksUrl = (lang: Lang, ids: number[]) => `${API}/appearances?ids=${ids.join(",")}&locale=${apiLocale(lang)}`;
export const setsUrl = (lang: Lang, query: string, classId: number) =>
  `${API}/sets?locale=${apiLocale(lang)}&limit=30${search(query)}${classId ? `&class=${classId}` : ""}`;
const setUrl = (lang: Lang, id: number) => `${API}/sets/${id}?locale=${apiLocale(lang)}`;

/** Pages and sets do not change within a catalog build, so an answer serves the whole visit. */
const VISIT = Infinity;
export const loadPage = <T>(url: string) => cachedJson<Page<T>>(url, VISIT);
export const pageIsHere = (url: string) => cachedNow(url, VISIT) !== undefined;
export const loadSet = (lang: Lang, id: number) => cachedJson<TransmogSetDetail>(setUrl(lang, id), VISIT);

/** Asks ahead of the click; a failure is told when the player gets there. */
export const warm = (answer: Promise<unknown>) => { answer.catch(() => undefined); };

/** Default armor filter of a slot: the class's armor, else the armor type of what is worn there. */
export function defaultArmor(slot: TransmogSlot, current?: TransmogAppearance, cls: TransmogClass | "" = ""): ArmorType | "all" {
  if (!armoredSlots.has(slot)) return "all";
  if (cls) return classArmor[cls];
  return current?.armor && current.armor !== "cosmetic" ? current.armor : "all";
}

/** One random look per armor slot. */
export async function randomLooks(lang: Lang, armor: ArmorType): Promise<Looks> {
  const picks = await Promise.all(randomSlots.map(async (slot) => {
    const url = appearancesUrl(lang, slot, "", armor);
    const first = await loadPage<TransmogAppearance>(url);
    const offset = first.total ? randomOffset(first.total) : 0;
    const look = first.data[offset] ?? (first.total ? (await loadPage<TransmogAppearance>(`${url}&cursor=${offsetCursor(offset)}`)).data[0] : undefined);
    return look ? [[slot, look]] : [];
  }));
  return Object.fromEntries(picks.flat());
}
