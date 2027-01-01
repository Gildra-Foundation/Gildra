"use client";

import { notifyLocaleQuery } from "@/components/platform/locale/useLocaleQuery";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasNotice } from "@gildra/atlas-ui/AtlasNotice";
import { AtlasGlide } from "@gildra/atlas-ui/AtlasGlide";
import { copyText } from "@gildra/atlas-ui/clipboard";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ClipboardCopy, Link2, RotateCcw, Save, Upload, X } from "lucide-react";
import { startTransition, useCallback, useDeferredValue, useEffect, useEffectEvent, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";
import { BuildImportDialog } from "@/components/talents/BuildImportDialog";
import { BuildLibraryMenu } from "@/components/talents/BuildLibraryMenu";
import { PopularBuilds } from "@/components/talents/PopularBuilds";
import { PvpCard, PvpPicker, PvpSlotRow } from "@/components/talents/PvpTalents";
import { activeBuildKey, BUILD_NAME_LIMIT, copyBuildName, libraryKey, openBuildLibrary, parseBuildLibrary, withBuild, writeBuildLibrary, type SavedBuild } from "@/components/talents/savedBuilds";
import { SpecMenu } from "@/components/talents/SpecMenuLazy";
import { TalentCardBody, TalentSheet } from "@/components/talents/TalentCard";
import { TalentHero } from "@/components/talents/TalentHero";
import { talentSearch } from "@/components/talents/talentSearch";
import { TalentSearchField } from "@/components/talents/TalentSearchField";
import { TalentTip, type TalentTipHandle } from "@/components/talents/TalentTip";
import { TalentTree, type TalentTreeActions } from "@/components/talents/TalentTree";
import { TalentTreePanel } from "@/components/talents/TalentTreePanel";
import { TreeTabs } from "@/components/talents/TreeTabs";
import { heroPathName, talentCalculatorCopy, talentThemeNames, type TalentCopyLang } from "@/components/talents/talentCalculatorCopy";
import { signatureOf, useTalentBuild } from "@/components/talents/useTalentBuild";
import page from "@/components/talents/talentAtlasPage.module.css";
import treeStyles from "@/components/talents/talentTree.module.css";
import bench from "@/components/talents/talentWorkbench.module.css";
import { readStored, useStored, writeStoredJson } from "@/lib/client/stored";
import { p } from "@/lib/i18n-paths";
import type { TalentCalculatorData, TalentKind, TalentNode } from "@/lib/talentCalculatorTypes";
import {
  buildSearchParams, decodeLoadout, emptyLoadout, kindOfNode, loadoutFromSearch, nodeAvailability, sanitizeLoadout, treeGeometry, withBuildInUrl,
  type Loadout, type SanitizedLoadout,
} from "@/lib/talentLoadoutState";
import type { PopularBuild } from "@/lib/talentPopularBuilds";
import type { TalentSpecTheme } from "@/lib/talentSpecThemes";
import { encodeWoWTalentLoadout, FURY_REFERENCE_LOADOUT, decodeWoWTalentLoadout, TALENT_HANDOFF_STORAGE_KEY } from "@/lib/wowTalentLoadout";

type Notice = { message: string; persistent?: boolean };
/** The build's name and the saved build it came from; without a signature it differs from what is saved. */
type OpenedBuild = { name: string; id: string | null; signature: string | null };

function ErrorState({ theme, lang }: { theme: TalentSpecTheme; lang: TalentCopyLang }) {
  const copy = talentCalculatorCopy[lang];
  const names = talentThemeNames(theme, lang);
  return <main className={page.page} lang={lang} data-talent-page="" data-spec={theme.slug}>
    <TalentHero theme={theme} lang={lang} />
    <section className={page.state} role="alert" aria-labelledby="tc-error-title">
      <h2 id="tc-error-title">{copy.errorTitle(names.spec)}</h2>
      <p>{copy.errorBody}</p>
    </section>
  </main>;
}

/** The specialization's colour marks only taken talents and the lit path between them. */
const specColors = (theme: TalentSpecTheme) => ({ "--tc-spec-accent": theme.accent, "--tc-spec-hot": theme.hot }) as CSSProperties;

/** The build a page opens with: the URL, then (for the Rotation Lab hand-off) the reference build, then an empty tree. */
function initialLoadoutFor(data: TalentCalculatorData, params: URLSearchParams, isFury: boolean): SanitizedLoadout {
  const fromUrl = loadoutFromSearch(data, params);
  if (fromUrl.loadout) return fromUrl.loadout;
  if (isFury && params.has("returnTo")) {
    const reference = decodeWoWTalentLoadout(data, FURY_REFERENCE_LOADOUT);
    if (reference) return sanitizeLoadout(data, reference);
  }
  return emptyLoadout(data);
}

type Props = { data: TalentCalculatorData | null; theme: TalentSpecTheme; lang: TalentCopyLang; search?: string; builds?: PopularBuild[] };

export function TalentCalculator({ data, ...props }: Props) {
  return data ? <Calculator data={data} {...props} /> : <ErrorState theme={props.theme} lang={props.lang} />;
}

/**
 * `search` is the query the page was opened with (from the server). The calculator writes the build into the
 * address itself and does not subscribe to it, so editing never re-renders the page through the router.
 */
function Calculator({ data, theme, lang, search = "", builds = [] }: Props & { data: TalentCalculatorData }) {
  const router = useRouter();
  const [searchParams] = useState(() => new URLSearchParams(search));
  const copy = talentCalculatorCopy[lang];
  const names = talentThemeNames(theme, lang);
  const defaultBuildName = copy.defaultBuildName(names.spec);
  const isFury = theme.slug === "fury-warrior";
  const [review, setReview] = useState<SanitizedLoadout | "invalid" | null>(
    () => loadoutFromSearch(data, searchParams).source === "invalid" ? "invalid" : null,
  );
  const reviewImport = (next: Loadout | null) => {
    const imported = next && "adjusted" in next ? next as SanitizedLoadout : null;
    setReview(imported?.adjusted || imported?.differentTree ? imported : null);
  };
  const [notice, setNotice] = useState<Notice | null>(null);
  const showNotice = useCallback((message: string, persistent = false) => setNotice({ message, persistent }), [setNotice]);
  const build = useTalentBuild(data, () => initialLoadoutFor(data, searchParams, isFury), copy, showNotice);
  const { loadout, budgets, spent, catalog, setNodeRank, cycleNodeChoice, rankOf } = build;
  const [savedBuilds] = useStored(libraryKey(theme.slug), parseBuildLibrary);
  const [opened, setOpened] = useState<OpenedBuild>({ name: defaultBuildName, id: null, signature: null });
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [importOpen, setImportOpen] = useState(false);
  const [pvpSlot, setPvpSlot] = useState<number | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const closeSheet = useCallback(() => setSheetId(null), [setSheetId]);
  const tipRef = useRef<TalentTipHandle>(null);
  const treesRef = useRef<HTMLDivElement>(null);
  const calculatorRef = useRef<HTMLElement>(null);
  const nodeById = useMemo(() => new Map(Object.values(data.trees).flatMap((tree) => tree.nodes.map((node) => [node.id, node] as const))), [data]);
  const pvpById = useMemo(() => new Map(data.pvpTalents.map((talent) => [talent.externalId, talent])), [data]);
  const geometry = useMemo(() => ({ class: treeGeometry(data.trees.class), hero: treeGeometry(data.trees.hero), spec: treeGeometry(data.trees.spec) }), [data]);

  const signature = useMemo(() => signatureOf(loadout), [loadout]);
  const buildSaved = opened.signature === signature;
  const missingPoints = Math.max(0, budgets.class + budgets.hero + budgets.spec - spent.class - spent.hero - spent.spec);
  const rotationFlow = searchParams.has("returnTo");
  const defaultReturnTo = p(lang, `/wow/rotation/${theme.slug}`);
  const askedReturnTo = searchParams.get("returnTo") ?? defaultReturnTo;
  const returnTo = new RegExp(`^/(?:ru/)?wow/rotation/${theme.slug}$`).test(askedReturnTo) ? askedReturnTo : defaultReturnTo;

  useEffect(() => {
    const calculator = calculatorRef.current;
    if (!calculator) return;
    calculator.dataset.interactive = "true";
    return () => { delete calculator.dataset.interactive; };
  }, []);

  // The build of the address, or the one opened last when the address carries none.
  const openFromAddress = useEffectEvent(() => {
    const params = new URLSearchParams(window.location.search);
    const library = openBuildLibrary(theme.slug, defaultBuildName);
    const fromUrl = loadoutFromSearch(data, params);
    let next: SanitizedLoadout | null = fromUrl.loadout;
    if (fromUrl.source === "invalid") next = emptyLoadout(data);
    if (fromUrl.source === "none" && !(isFury && params.has("returnTo"))) {
      const activeId = readStored(activeBuildKey(theme.slug));
      const decoded = decodeLoadout(library.find((item) => item.id === activeId)?.loadout ?? "");
      if (decoded) next = sanitizeLoadout(data, decoded);
    }
    if (fromUrl.source === "invalid") setReview("invalid");
    else reviewImport(next);
    if (next) build.open(next);
    const saved = next ? library.find((item) => item.loadout === signatureOf(next)) : undefined;
    setOpened({ name: saved?.name ?? defaultBuildName, id: saved?.id ?? null, signature: saved?.loadout ?? null });
  });
  const dataKey = `${data.specId}:${data.buildVersion}:${data.heroSubtreeId}`;
  useEffect(() => {
    const open = () => openFromAddress();
    open();
    window.addEventListener("popstate", open);
    return () => window.removeEventListener("popstate", open);
  }, [dataKey, lang, theme.slug]);

  // The address always describes the build on screen (?build=<in-game string>&pvp=…), so a copied URL shares it.
  useEffect(() => {
    if (review) return; // Keep the original link until the player accepts the imported ranks.
    const timer = window.setTimeout(() => {
      const url = withBuildInUrl(window.location.href, data, loadout);
      if (url.href !== window.location.href) {
        window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
        notifyLocaleQuery();
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [data, loadout, review]);

  useEffect(() => {
    if (!notice || notice.persistent) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const treeActions = useMemo<TalentTreeActions>(() => ({
    activate: (node, pointer) => {
      const rank = rankOf(node);
      if (node.nodeType === "choice" && node.choices.length > 1) {
        // On touch the option is picked in the sheet; a mouse click takes the first option, then switches.
        if (pointer === "touch") return false;
        if (rank >= node.maxRanks) return cycleNodeChoice(node, 1);
      }
      // A tap also opens the talent's sheet, which says why a rank cannot be added: no extra notice then.
      return rank < node.maxRanks ? setNodeRank(node, rank + 1, undefined, pointer === "touch") : false;
    },
    decrement: (node) => setNodeRank(node, rankOf(node) - 1),
    cycle: cycleNodeChoice,
    inspect: (node, anchor, pointer) => {
      if (pointer === "touch") {
        tipRef.current?.hide();
        // The rank change paints first; the sheet follows in a transition.
        startTransition(() => setSheetId(node?.id ?? null));
        return;
      }
      if (node && anchor) tipRef.current?.show(node.id, anchor); else tipRef.current?.hide();
    },
  }), [cycleNodeChoice, rankOf, setNodeRank, setSheetId]);

  const reveal = useRef<((kind: TalentKind, node: HTMLElement) => void) | null>(null);
  const searchResult = useMemo(() => talentSearch(nodeById.values(), deferredQuery), [deferredQuery, nodeById]);
  const searchMatches = searchResult?.matches ?? null;
  const jumpToMatch = useCallback((value: string) => {
    // Enter can precede the debounced update of the highlights.
    setQuery(value);
    const id = talentSearch(nodeById.values(), value)?.matches.values().next().value;
    if (!id) return;
    const node = treesRef.current?.querySelector<HTMLElement>(`[data-talent-node="${CSS.escape(id)}"]`);
    if (node) reveal.current?.(kindOfNode(id), node);
  }, [nodeById, setQuery]);

  const cardOf = (node: TalentNode) => {
    const rank = loadout.ranks.get(node.id) ?? 0;
    const kind = kindOfNode(node.id);
    const { available, reason } = nodeAvailability(node, kind, loadout.ranks, spent[kind], catalog, copy);
    return { kind, available, model: { node, rank, selectedChoice: loadout.choices.get(node.id), lockReason: rank || available ? "" : reason } };
  };
  // One tooltip for every node and PvP talent; it re-renders with the build, the trees do not.
  const describe = (id: string) => {
    const talent = id.startsWith("pvp:") ? pvpById.get(Number(id.slice(4))) : undefined;
    if (talent) return <PvpCard talent={talent} copy={copy} lang={lang} />;
    const node = nodeById.get(id);
    return node ? <TalentCardBody model={cardOf(node).model} copy={copy} lang={lang} /> : null;
  };

  /** Puts another whole build on screen; the notice offers the way back. */
  const load = (next: Loadout, from: OpenedBuild) => {
    const original = window.location.href;
    build.replace(next, () => {
      setOpened(opened);
      setReview(review);
      // A pending review owns the unmodified link, including rejected talents.
      if (review) {
        window.history.replaceState(window.history.state, "", original);
        notifyLocaleQuery();
      }
    });
    reviewImport(next);
    setSheetId(null);
    setOpened(from);
  };
  const reset = () => {
    if (!spent.class && !spent.hero && !spent.spec && !loadout.pvp.some((id) => id !== null)) return;
    load(emptyLoadout(data), opened);
    showNotice(copy.talentsReset, true);
  };
  const copyOut = async (value: string, success: string) => {
    try {
      await copyText(value);
      showNotice(success);
    } catch {
      window.prompt(copy.copyManually, value);
    }
  };
  // A browser that refuses storage keeps the builds until the page is closed, and the player is told so.
  const keep = (library: SavedBuild[], activeId: string | null, message: string) => {
    const kept = writeBuildLibrary(theme.slug, library, activeId);
    showNotice(kept ? message : copy.storageBlocked, !kept);
  };
  const saveBuild = (asCopy = false) => {
    if (review) { showNotice(copy.reviewImport); return; }
    const name = opened.name.trim() || defaultBuildName;
    const { saved, builds: library } = withBuild(savedBuilds, theme.slug, asCopy ? null : opened.id, { name: asCopy ? copyBuildName(savedBuilds, name, copy.copySuffix) : name, loadout: signature, buildVersion: data.buildVersion });
    setOpened({ name: saved.name, id: saved.id, signature });
    keep(library, saved.id, asCopy ? copy.copySaved : copy.buildSaved(saved.name));
  };
  const loadSavedBuild = (saved: SavedBuild) => {
    const decoded = decodeLoadout(saved.loadout);
    if (!decoded) { showNotice(copy.savedBuildBroken, true); return false; }
    const next = sanitizeLoadout(data, decoded);
    load(next, { name: saved.name, id: saved.id, signature: signatureOf(next) });
    writeBuildLibrary(theme.slug, savedBuilds, saved.id);
    showNotice(copy.loaded(saved.name));
    return true;
  };
  const deleteSavedBuild = (saved: SavedBuild) => {
    if (!window.confirm(copy.deleteConfirm(saved.name))) return;
    const wasOpen = opened.id === saved.id;
    if (wasOpen) setOpened({ ...opened, id: null, signature: null });
    keep(savedBuilds.filter((item) => item.id !== saved.id), wasOpen ? null : opened.id, copy.buildDeleted);
  };
  const createNewBuild = () => {
    load(emptyLoadout(data), { name: copy.newBuildName(names.spec), id: null, signature: null });
    writeBuildLibrary(theme.slug, savedBuilds, null);
    showNotice(copy.newBuildCreated, true);
  };
  const importBuild = (next: SanitizedLoadout, source?: URLSearchParams) => {
    load(next, { name: copy.importedBuildName(names.spec), id: null, signature: null });
    if (source && (next.adjusted || next.differentTree)) {
      const url = withBuildInUrl(window.location.href, data, emptyLoadout(data));
      url.searchParams.set("hero", String(data.heroSubtreeId));
      source.forEach((value, key) => url.searchParams.set(key, value));
      window.history.replaceState(window.history.state, "", url);
      notifyLocaleQuery();
    }
    setImportOpen(false);
    if (!next.adjusted && !next.differentTree) showNotice(copy.imported);
  };
  const loadPopularBuild = (next: Loadout, name: string) => {
    load(next, { name: name.slice(0, BUILD_NAME_LIMIT), id: null, signature: null });
    showNotice(copy.loaded(name));
  };
  const goToHero = (params: URLSearchParams, heroId: number) => {
    params.set("hero", String(heroId));
    if (rotationFlow) params.set("returnTo", returnTo);
    router.push(p(lang, `/talents/${theme.slug}?${params}`), { scroll: false });
  };
  const openOtherHero = (gameString: string, heroId: number, pvp?: string) =>
    goToHero(new URLSearchParams({ build: gameString, ...(pvp ? { pvp } : {}) }), heroId);
  const switchHero = (event: ReactMouseEvent<HTMLAnchorElement>, heroId: number) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (heroId !== data.heroSubtreeId) goToHero(buildSearchParams(data, loadout, true), heroId);
  };
  const sendToRotation = () => {
    const talentLoadout = encodeWoWTalentLoadout(data, loadout.ranks, loadout.choices);
    const talentBuildName = opened.name.trim() || defaultBuildName;
    writeStoredJson(TALENT_HANDOFF_STORAGE_KEY, { talentLoadout, talentBuildName }, "session");
    router.push(`${returnTo}?${new URLSearchParams({ talentLoadout, talentBuildName })}`);
  };

  const entryIcon = (kind: TalentKind) => data.trees[kind].nodes.find((node) => node.entryNode)?.choices.find((choice) => choice.iconUrl)?.iconUrl;
  const heroPanelIcon = entryIcon("hero") ?? data.heroIconUrl;
  const panelIcon: Record<TalentKind, string> = {
    class: theme.classIconUrl, hero: heroPanelIcon,
    spec: theme.iconUrl !== theme.classIconUrl ? theme.iconUrl : entryIcon("spec") ?? theme.classIconUrl,
  };
  const heroIcon = (id: number) => id === data.heroSubtreeId ? heroPanelIcon : data.heroPaths?.find((path) => path.id === id)?.iconUrl;
  const treeTitle: Record<TalentKind, string> = { class: data.className, hero: data.heroName, spec: data.specName };
  const sheetNode = sheetId ? nodeById.get(sheetId) : undefined;
  const sheet = sheetNode ? cardOf(sheetNode) : null;

  const renderTree = (kind: TalentKind) => <TalentTreePanel key={kind} variant={kind} title={treeTitle[kind]} spent={spent[kind]} budget={budgets[kind]} iconSrc={panelIcon[kind]}>
    <TalentTree tree={data.trees[kind]} kind={kind} title={treeTitle[kind]} geometry={geometry[kind]} ranks={build.ranks[kind]} choices={build.choices[kind]} spent={spent[kind]} catalog={catalog} copy={copy} matches={searchMatches} inspectedId={sheet?.kind === kind ? sheet.model.node.id : null} actions={treeActions} />
  </TalentTreePanel>;

  return (
    <main ref={calculatorRef} className={page.page} style={specColors(theme)} lang={lang} data-talent-page="" data-spec={theme.slug} data-hero={data.heroSubtreeId}>
      <TalentHero theme={theme} lang={lang}
        back={rotationFlow ? <button className={page.back} type="button" onClick={() => router.push(returnTo)}>{copy.backToRotation}</button> : null} />
      {review === "invalid" ? (
        <div role="alert" data-talent-invalid="">
          <AtlasNotice tone="caution" title={copy.brokenLoadout(names.spec)}
            action={<AtlasButton size="sm" onClick={createNewBuild}>{copy.startNew}</AtlasButton>}>
            {copy.retryImport}
          </AtlasNotice>
        </div>
      ) : review ? (
        <div role="alert" data-talent-import-review="">
          <AtlasNotice tone="caution" title={copy.reviewImport}
            action={<AtlasButton size="sm" onClick={() => setReview(null)}>{copy.useImported}</AtlasButton>}>
            {review.differentTree ? copy.differentTree : null}{" "}
            {review.adjusted ? copy.adjustedLink : null}{" "}
            {review.lostTalents?.join(", ")}
          </AtlasNotice>
        </div>
      ) : null}
      <section className={bench.toolbar} aria-label={copy.toolbarLabel} data-talent-toolbar="">
        <div className={bench.pick}>
          <SpecMenu current={theme} localePrefix={lang === "ru" ? "/ru" : ""} lang={lang} />
          <AtlasGlide className={bench.heroSwitch} aria-label={copy.heroPathsLabel}>{theme.heroPaths.map((hero) => {
            const icon = heroIcon(hero.id);
            return <Link key={hero.id} href={p(lang, `/talents/${theme.slug}?hero=${hero.id}`)} prefetch={false} scroll={false} data-route-scroll="keep" aria-current={hero.id === data.heroSubtreeId ? "page" : undefined} onClick={(event) => switchHero(event, hero.id)}>
              {icon ? <img src={icon} alt="" width={24} height={24} decoding="async" /> : null}<span>{heroPathName(hero, lang)}</span>
            </Link>;
          })}</AtlasGlide>
        </div>
        <div className={bench.actions}>
          <button type="button" className={bench.iconButton} onClick={() => setImportOpen(true)} title={copy.importTitle} data-build-import-open=""><Upload aria-hidden="true" /><span>{copy.importShort}</span></button>
          <button type="button" className={bench.iconButton} onClick={() => void copyOut(withBuildInUrl(window.location.href, data, loadout, true).toString(), copy.linkCopied)} title={copy.share} disabled={Boolean(review)} data-share-link=""><Link2 aria-hidden="true" /><span>{copy.linkShort}</span></button>
          <button type="button" className={bench.iconButton} onClick={reset} title={copy.resetShort} disabled={review === "invalid"} data-reset=""><RotateCcw aria-hidden="true" /><span>{copy.resetShort}</span></button>
          <button type="button" className={bench.copy} onClick={() => void copyOut(encodeWoWTalentLoadout(data, loadout.ranks, loadout.choices), copy.gameStringCopied)} disabled={Boolean(review)} data-copy-game-string=""><ClipboardCopy aria-hidden="true" /><span>{copy.copyGameString}</span></button>
        </div>
      </section>
      <PopularBuilds builds={builds} data={data} theme={theme} lang={lang} loadout={loadout} heroIcon={heroIcon} onLoad={loadPopularBuild} onOtherHero={openOtherHero} />
      <TreeTabs copy={copy} counts={searchResult?.counts} reveal={reveal} spent={spent} budgets={budgets} trees={treesRef} onSelect={closeSheet} />
      <section className={bench.workspace} style={{ "--fr-class": `${geometry.class.cellsX}fr`, "--fr-hero": `${Math.max(geometry.hero.cellsX, 6)}fr`, "--fr-spec": `${geometry.spec.cellsX}fr` } as CSSProperties}>
        <div className={bench.trees} ref={treesRef} data-tree-strip="">
          {renderTree("class")}
          {renderTree("hero")}
          {renderTree("spec")}
        </div>
        <section className={bench.side} aria-label={copy.pvpTalents}>
          <div className={bench.pvp} role="group" aria-label={copy.pvpTalents}>
            <span className={bench.sideLabel}>{copy.pvpTalents}</span>
            <PvpSlotRow talents={pvpById} pvp={loadout.pvp} openSlot={pvpSlot} tip={tipRef} copy={copy} onOpen={setPvpSlot} onClear={(slot) => build.setPvp(slot, null)} />
          </div>
          <TalentSearchField onFind={jumpToMatch} count={searchMatches?.size ?? 0} copy={copy} onQueryChange={setQuery} />
          <div className={bench.library}>
            <BuildLibraryMenu canSave={!review} name={opened.name} builds={savedBuilds} activeId={opened.id} copy={copy} onRename={(name) => setOpened({ ...opened, name, signature: null })} onNew={createNewBuild} onSave={saveBuild} onLoad={loadSavedBuild} onDelete={deleteSavedBuild} />
            <button type="button" className={bench.save} data-saved={buildSaved && !rotationFlow || undefined} disabled={Boolean(review) || (rotationFlow && !build.complete)} onClick={rotationFlow ? sendToRotation : () => saveBuild()}>
              {buildSaved && !rotationFlow ? <Check aria-hidden="true" /> : <Save aria-hidden="true" />}
              <span>{rotationFlow ? (build.complete ? copy.useInTrainer : copy.pointsLeft(missingPoints)) : buildSaved ? copy.buildIsSaved : opened.id ? copy.saveChanges : copy.saveBuildCta}</span>
            </button>
          </div>
        </section>
      </section>
      {sheet ? <div className={page.sheetSpace} aria-hidden="true" /> : null}
      {notice ? <div className={bench.toast} role="status" aria-live="polite" data-talent-toast="" data-over-sheet={sheet ? "" : undefined}>
        <span>{notice.message}</span>
        {build.undo ? <button type="button" onClick={() => { build.undo?.(); setSheetId(null); showNotice(copy.buildRestored); }}>{copy.undo}</button> : null}
        {notice.persistent ? <button type="button" aria-label={copy.closeNotice} onClick={() => setNotice(null)}><X aria-hidden="true" /></button> : null}
      </div> : null}
      {importOpen ? <BuildImportDialog data={data} lang={lang} otherHero={theme.heroPaths.find((hero) => hero.id !== data.heroSubtreeId)} onImport={importBuild} onOtherHero={openOtherHero} onClose={() => setImportOpen(false)} /> : null}
      {pvpSlot !== null ? <PvpPicker talents={pvpById} pvp={loadout.pvp} slot={pvpSlot} specName={names.spec} copy={copy} onChoose={(id) => { build.setPvp(pvpSlot, id); setPvpSlot(null); }} onClear={() => build.setPvp(pvpSlot, null)} onClose={() => setPvpSlot(null)} /> : null}
      <TalentTip ref={tipRef} render={describe} id="talent-tip" className={treeStyles.tip} data-talent-tip="" />
      {sheet ? <TalentSheet model={sheet.model} copy={copy} lang={lang}
        canAdd={sheet.available && (sheet.model.rank > 0 || spent[sheet.kind] < budgets[sheet.kind])}
        onStep={(direction) => { setNodeRank(sheet.model.node, sheet.model.rank + direction); }}
        onPick={(choiceId) => { setNodeRank(sheet.model.node, Math.max(1, sheet.model.rank), choiceId); }}
        onClose={closeSheet} /> : null}
    </main>
  );
}
