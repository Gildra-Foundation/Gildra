"use client";
import { memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import { AtlasMoney } from "@gildra/atlas-ui/AtlasMoney";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { AtlasSkeleton } from "@gildra/atlas-ui/AtlasState";
import { AtlasWorkbench } from "@gildra/atlas-ui/AtlasWorkbench";
import { AUCTION_COMPARE_LIMIT, auctionRegions, invalidAuctionItemId, type AuctionMarketItem, type AuctionMarketView, type AuctionRegion } from "@/lib/wow/auctionBrowser";
import { auctionCategory, type AuctionCategoryKey } from "@/lib/wow/auctionMarketCategories";
import { sortSummaries, type AuctionSortKey } from "@/lib/wow/auctionMarketSummary";
import type { CompareSortKey } from "@/lib/wow/auctionMarketCompare";
import { readStoredJson, writeStoredJson } from "@/lib/client/stored";
import { useMediaQuery } from "@/lib/client/useMediaQuery";
import { useRequest } from "@/lib/client/useRequest";
import { notifyLocaleQuery } from "@/components/platform/locale/useLocaleQuery";
import { auctionCopy } from "./auctionCopy";
import { AuctionCategories } from "./AuctionCategories";
import { AuctionCombobox, type ComboOption } from "./AuctionCombobox";
import { AuctionCompare, AuctionCompareTray } from "./AuctionCompare";
import { auctionErrorMessage } from "./auctionErrors";
import { AuctionItemDetail } from "./AuctionItemDetail";
import { AuctionMarketTable, AuctionSort } from "./AuctionMarketTable";
import { AuctionError, AuctionItemLabel } from "./AuctionMarketParts";
import { auctionApi as api, auctionRequest, currentItems, DEFAULT_CATEGORY, nextCompareSort, nextSort, readAuctionView, toggleItem, writeAuctionView, type AuctionView } from "./auctionState";
import styles from "./auction.module.css";

type Remembered = { region?: string; realms?: Record<string, string> };
const STORE = "gildra:auction";
const remembered = () => (readStoredJson(STORE) ?? {}) as Remembered;
const remember = (region: string, realm: string) =>
  writeStoredJson(STORE, { region, realms: { ...remembered().realms, ...(realm ? { [region]: realm } : {}) } });

function useDebounced<T>(value: T, delay: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => { const timer = setTimeout(() => setSettled(value), delay); return () => clearTimeout(timer); }, [value, delay]);
  return settled;
}

/** A handler that keeps one identity across renders and always calls the latest
 *  closure, so memoised rows and chips skip re-rendering when the view changes. */
function useStableHandler<A extends unknown[]>(handler: (...args: A) => void) {
  const latest = useRef(handler);
  useLayoutEffect(() => { latest.current = handler; });
  return useCallback((...args: A) => latest.current(...args), []);
}

const CategoryNav = memo(AuctionCategories);

/** Room for the item beside the list (the workbench splits at the same width); below it the item is a dialog. */
const WIDE = "(min-width: 1100px)";

export function AuctionBrowser({ lang }: { lang: "ru" | "en" }) {
  const c = auctionCopy[lang], searchParams = useSearchParams();
  const [memory] = useState(remembered);
  const realmHistory = useRef({ ...memory.realms });
  const view = useMemo(() => {
    const params = new URLSearchParams(searchParams.toString()), region = params.get("region") ?? memory.region ?? "eu";
    return readAuctionView(params, { region: memory.region, realm: memory.realms?.[region] });
  }, [searchParams, memory]);
  const go = useCallback((patch: Partial<AuctionView>, mode: "push" | "replace" = "push") => {
    const next = { ...view, ...patch };
    const params = writeAuctionView(next);
    // An explicit EU choice must override a previously remembered non-EU region.
    if (memory.region && next.region !== memory.region) params.set("region", next.region);
    const query = params.toString().replace(/%2C/g, ","), url = `${window.location.pathname}${query ? `?${query}` : ""}`;
    const history = window.history;
    if (mode === "push" && next.item !== null && view.item === null) {
      // Pair the list with this particular detail entry, including after Forward.
      const listId = performance.now();
      history.replaceState({ auctionList: listId }, "", window.location.href);
      history.pushState({ auctionParent: listId }, "", url);
    } else if (mode === "push") history.pushState(null, "", url);
    else {
      const state = next.item === null
        ? { auctionList: history.state?.auctionList }
        : { auctionParent: history.state?.auctionParent };
      history.replaceState(state, "", url);
    }
    notifyLocaleQuery();
    if (patch.region !== undefined || patch.realm !== undefined) remember(next.region, next.realm);
  }, [view, memory.region]);

  const category = auctionCategory(view.category);
  const needsRealm = view.compare || category?.market === "realm" || view.q !== "" || view.itemMarket === "realm" && view.item !== null;

  function switchRegion(region: AuctionRegion) {
    // Include realms opened from a shared link, even when browser storage is unavailable.
    if (view.realm) realmHistory.current[view.region] = view.realm;
    setRealmText(null);
    go({ region, realm: realmHistory.current[region] ?? "" });
  }

  /* Realms load only when the realm field is on screen. */
  const realms = useRequest<{ realms: { slug: string; name: string }[] }>(needsRealm ? api({ action: "realms", region: view.region, lang }) : null, auctionRequest);
  const [realmText, setRealmText] = useState<string | null>(null);
  const realmName = realms.data?.realms.find(realm => realm.slug === view.realm)?.name ?? "";
  const realmOptions = useMemo<ComboOption[]>(() => {
    const list = realms.data?.realms ?? [], text = (realmText ?? "").trim().toLocaleLowerCase(lang);
    const matches = text ? list.filter(realm => realm.name.toLocaleLowerCase(lang).includes(text) || realm.slug.includes(text.replace(/\s+/g, "-"))) : list;
    return matches.slice(0, 60).map(realm => ({ key: realm.slug, label: realm.name }));
  }, [realms.data, realmText, lang]);

  /* Search box: suggestions from the market as you type, Enter shows every match. */
  const [findText, setFindText] = useState<string | null>(null);
  const typed = findText ?? view.q, settled = useDebounced(typed.trim(), 300);
  const queryError = typed.trim().length > 100 ? c.queryLimit : invalidAuctionItemId(typed.trim()) ? c.invalidId : undefined;
  const suggestUrl = !queryError && findText !== null && settled === typed.trim() && settled.length >= 2 ? api({ action: "market", region: view.region, lang, q: settled, limit: "8", ...(view.realm ? { realm: view.realm } : {}) }) : null;
  const suggestions = useRequest<AuctionMarketView>(suggestUrl, auctionRequest);
  const suggestOptions = useMemo<ComboOption[]>(() => (suggestions.data?.items ?? []).map(item => ({
    key: `${item.market}:${item.itemId}`, label: item.name ?? String(item.itemId),
    render: <span className={styles.suggestion}><AuctionItemLabel item={item} lang={lang} size={28} /><span className={styles.suggestionEnd}>
      <AtlasMoney value={item.minPrice} locale={lang} />
      {view.compare ? view.items.includes(item.itemId) ? <Check size={16} aria-hidden="true" className={styles.suggestionPicked} /> : <Plus size={16} aria-hidden="true" className={styles.suggestionAdd} /> : null}
    </span></span>,
  })), [suggestions.data, lang, view.compare, view.items]);

  /* The list itself. */
  const listUrl = view.compare || invalidAuctionItemId(view.q) ? null : view.q ? api({ action: "market", region: view.region, lang, q: view.q, ...(view.realm ? { realm: view.realm } : {}) })
    : category && (category.market === "commodities" || view.realm) ? api({ action: "market", region: view.region, lang, category: category.key, ...(category.market === "realm" ? { realm: view.realm } : {}) }) : null;
  const list = useRequest<AuctionMarketView>(listUrl, auctionRequest);
  const previousList = useDeferredValue(list.data);
  const deferred = list.data === previousList ? previousList : null;
  // Reagents of one expansion share an item level; gear levels vary, so gear is never split.
  const split = useMemo(() => category?.group === "gear" && !view.q ? { rows: deferred?.items ?? [], split: false } : currentItems(deferred?.items ?? []), [deferred, category, view.q]);
  const showAll = view.all || Boolean(view.q) || !split.split;
  const rows = useMemo(() => {
    const base = showAll ? deferred?.items ?? [] : split.rows;
    if (view.sort) return sortSummaries(base, view.sort, view.dir, lang);
    // Default: newest expansion first, then by name with ranks together.
    return [...base].sort((a, b) => (b.level ?? 0) - (a.level ?? 0) || (a.name ?? "").localeCompare(b.name ?? "", lang) || (a.rank ?? 0) - (b.rank ?? 0) || a.itemId - b.itemId);
  }, [deferred, split, showAll, view.sort, view.dir, lang]);
  const mixed = new Set((deferred?.items ?? []).map(item => item.market)).size > 1;

  /* Items the tray and the detail can name without another request. */
  const [known, setKnown] = useState(() => new Map<number, AuctionMarketItem>());
  const trayMissing = !view.compare && view.items.some(id => !known.has(id) && !deferred?.items.some(item => item.itemId === id));
  const trayData = useRequest<AuctionMarketView>(trayMissing ? api({ action: "market", region: view.region, lang, items: view.items.join(","), ...(view.realm ? { realm: view.realm } : {}) }) : null, auctionRequest);
  const knownItems = useMemo(() => {
    const map = new Map(known);
    for (const item of [...(trayData.data?.items ?? []), ...(deferred?.items ?? [])]) if (!map.has(item.itemId) || item.market === "commodities") map.set(item.itemId, item);
    return map;
  }, [known, trayData.data, deferred]);

  const add = (item: AuctionMarketItem) => {
    setKnown(previous => new Map(previous).set(item.itemId, item));
    if (view.items.includes(item.itemId) || view.items.length >= AUCTION_COMPARE_LIMIT) return;
    go({ items: [...view.items, item.itemId] }, "replace");
  };
  const toggle = (item: AuctionMarketItem) => {
    setKnown(previous => new Map(previous).set(item.itemId, item));
    const items = toggleItem(view.items, item.itemId);
    go({ items, compare: view.compare && items.length > 0 }, "replace");
  };
  const wide = useMediaQuery(WIDE), beside = wide && !view.compare;
  // The router can commit the destination before a popstate listener runs.
  // Carry edits across that render only when returning to this detail's list.
  const detailOrigin = useRef<{ parent: number; view: AuctionView } | null>(null);
  useLayoutEffect(() => {
    const parent = window.history.state?.auctionParent;
    const previous = detailOrigin.current;
    detailOrigin.current = view.item !== null && parent != null ? { parent, view } : null;
    if (view.item === null && previous && previous.parent === window.history.state?.auctionList) {
      go({ ...previous.view, item: null }, "replace");
    }
  }, [go, view]);
  const open = (item: Pick<AuctionMarketItem, "itemId" | "market">) => {
    go({ item: item.itemId, itemMarket: item.market }, view.item === null ? "push" : "replace");
  };
  const closeItem = () => {
    if (beside) document.querySelector<HTMLElement>(`[data-item-open="${view.itemMarket}:${view.item}"]`)?.focus({ preventScroll: true });
    if (window.history.state?.auctionParent != null) window.history.back();
    else go({ item: null }, "replace");
  };
  const sortBy = (key: AuctionSortKey | "", dir?: "asc" | "desc") => go(!key ? { sort: "", dir: "asc" } : dir ? { sort: key, dir } : nextSort(view, key), "replace");
  const sortCompareBy = (key: CompareSortKey | "", dir?: "asc" | "desc") => go(!key ? { csort: "", cdir: "asc" } : dir ? { csort: key, cdir: dir } : nextCompareSort(view, key), "replace");
  const removeCompared = (id: number) => { const items = view.items.filter(value => value !== id); go({ items, compare: view.compare && items.length > 0 }, "replace"); };

  /* In the comparison the categories fold away; opening it brings the search box and the table into view. */
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const scrollPending = useRef(false);
  const openCompare = () => { setCategoriesOpen(false); scrollPending.current = true; go({ compare: true, item: null }); };
  useEffect(() => {
    if (!view.compare || !scrollPending.current) return;
    scrollPending.current = false;
    const frame = requestAnimationFrame(() => document.getElementById("auction-search")?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [view.compare]);
  const pickCategory = (key: AuctionCategoryKey) => { setFindText(null); go({ category: key, q: "", compare: false, sort: "", all: false, item: null }); };
  const pickCategoryStable = useStableHandler(pickCategory);
  const toggleStable = useStableHandler(toggle);
  const openStable = useStableHandler(open);
  const submitSearch = (text: string) => {
    const q = text.trim();
    if (q.length > 100 || invalidAuctionItemId(q)) return;
    if (!q) {
      setFindText(null);
      if (view.q) go({ q: "", category: view.returnTo ?? DEFAULT_CATEGORY, sort: "", all: false, item: null });
      return;
    }
    if (q.length < 2 && !/^\d$/.test(q)) return;
    setFindText(null); go({ q, returnTo: view.category || view.returnTo, category: "", compare: false, sort: "", all: false, item: null });
  };

  const title = view.compare ? c.compareTitle : view.q ? `«${view.q}»` : category ? c.categories[category.key] : "";
  const realmMissing = category?.market === "realm" && !view.realm;

  const rail = <div id="auction-search" className={styles.rail} data-compact={view.compare || undefined}>
    <div className={styles.toolbar} data-realm={needsRealm || undefined}>
      <AuctionCombobox id="auction-find" className={styles.findField} label={c.find} value={typed} placeholder={view.compare ? c.addItem : c.findPlaceholder}
        icon={<Search size={16} />} busy={suggestions.loading} options={suggestOptions} empty={suggestions.data ? c.noSuggestions : undefined}
        error={queryError} clearLabel={c.clearSearch} onText={setFindText} onSubmitText={submitSearch}
        onPick={option => {
          const [market, id] = option.key.split(":"), item = suggestions.data?.items.find(row => `${row.market}:${row.itemId}` === option.key);
          if (view.compare && item) { add(item); setFindText(""); return; }
          setFindText(null); open({ itemId: Number(id), market: market === "realm" ? "realm" : "commodities" });
        }} />
      <AtlasSelect className={styles.regionField} aria-label={c.region} value={view.region} onChange={event => switchRegion(event.target.value as AuctionRegion)}>
        {auctionRegions.map(region => <option key={region} value={region}>{region.toUpperCase()}</option>)}
      </AtlasSelect>
      {needsRealm ? <AuctionCombobox id="auction-realm" className={styles.realmField} label={c.realm} value={realmText ?? realmName}
        placeholder={realms.loading ? c.loadingRealms : c.realmPick} disabled={!realms.data}
        options={realmOptions} empty={c.realmEmpty} onText={setRealmText} onDiscard={() => setRealmText(null)}
        onPick={option => { setRealmText(null); go({ realm: option.key }, "replace"); }} /> : null}
    </div>
    {needsRealm && realms.error ? <div className={styles.error} role="alert"><p>{auctionErrorMessage(realms.error.code, lang)}</p><AtlasButton size="sm" onClick={realms.reload}>{c.retry}</AtlasButton></div> : null}
    {view.compare ? <button type="button" className={styles.categoriesToggle} aria-expanded={categoriesOpen} aria-controls="auction-categories" onClick={() => setCategoriesOpen(value => !value)}>
      <span>{c.categoriesLabel}</span><ChevronDown size={16} aria-hidden="true" />
    </button> : null}
    <CategoryNav lang={lang} region={view.region} realm={view.realm} active={!view.q && !view.compare ? view.category || null : null} hidden={view.compare && !categoriesOpen} onPick={pickCategoryStable} />
  </div>;

  const detail = view.item ? <AuctionItemDetail key={`${view.itemMarket}:${view.item}`} beside={beside} itemId={view.item} market={view.itemMarket} region={view.region} realm={view.realm} lang={lang}
    quantity={view.qty} onQuantity={qty => go({ qty }, "replace")}
    preview={knownItems.get(view.item)} picked={view.items.includes(view.item)} onToggle={toggle} onClose={closeItem} /> : null;

  return <AtlasWorkbench rail={rail} width={264} className={styles.browser}>
    <div className={styles.answer} data-item={beside && detail ? true : undefined}>
      <section id="auction-results" className={styles.results} aria-labelledby="auction-results-title">
        <div className={styles.resultsHead}>
          <h2 id="auction-results-title" className={styles.resultsTitle}>{title} · {view.region.toUpperCase()}{needsRealm && view.realm ? ` · ${realmName || view.realm}` : ""}</h2>
          {!view.compare && !view.q && split.split ? <AtlasSegmented className={styles.segmented} size="sm" aria-label={c.all} value={view.all ? "all" : "current"}
            onValueChange={value => go({ all: value === "all" }, "replace")} options={[{ value: "current", label: c.current }, { value: "all", label: c.all }]} /> : null}
          {!view.compare && rows.length ? <AuctionSort lang={lang} sort={view.sort} dir={view.dir} onSort={sortBy} /> : null}
          {view.compare ? <div className={styles.compareActions}>
            <button type="button" className={styles.trayClear} onClick={() => go({ items: [], compare: false }, "replace")}>{c.clear}</button>
            <AtlasButton size="sm" onClick={() => go({ compare: false })}>{c.backToList}</AtlasButton>
          </div> : null}
        </div>
        <div aria-busy={list.loading}>
          {view.compare ? <AuctionCompare key={`${view.region}:${view.realm}`} ids={view.items} region={view.region} realm={view.realm} lang={lang} known={knownItems} onOpen={open} onRemove={removeCompared}
              quantity={view.qty} onQuantity={qty => go({ qty }, "replace")} sort={view.csort} dir={view.cdir} onSort={sortCompareBy} />
            : invalidAuctionItemId(view.q) ? <p className={styles.empty}>{c.invalidId}</p>
            : realmMissing ? <p className={styles.empty}>{c.realmNeeded}</p>
            : list.error ? <AuctionError error={list.error} onRetry={list.reload} lang={lang} />
            : (list.loading || list.data) && !deferred ? <AtlasSkeleton variant="rows" count={12} label={c.loading} className={styles.skeleton} />
            : deferred ? <div className={styles.listWrap} data-pending={list.loading || undefined}>
              {deferred.stale ? <p className={styles.warning} role="status">{c.stale}</p> : null}
              {deferred.truncated ? <p className={styles.warning} role="status">{c.partial}</p> : null}
              {rows.length ? <AuctionMarketTable items={rows} lang={lang} sort={view.sort} dir={view.dir} onSort={sortBy} selected={view.items} onToggle={toggleStable} onOpen={openStable} mixed={mixed} label={title}
                  opened={view.item ? `${view.itemMarket}:${view.item}` : null} beside={beside} />
                : <div className={styles.stateBox}><p className={styles.stateText}>{c.emptyMarket}</p>{view.q ? <p className={styles.empty}>{c.emptyMarketHint}</p> : null}</div>}
            </div> : null}
        </div>
      </section>
      {detail}
    </div>
    {!view.compare ? <AuctionCompareTray ids={view.items} known={knownItems} lang={lang} onCompare={openCompare}
      onClear={() => go({ items: [], compare: false }, "replace")} onRemove={removeCompared} /> : null}
  </AtlasWorkbench>;
}
