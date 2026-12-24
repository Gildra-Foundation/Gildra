"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { preconnect } from "react-dom";
import { LocateFixed, Pause, Play, ZoomIn, ZoomOut } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasTabs } from "@gildra/atlas-ui/AtlasTabs";
import { copyText } from "@gildra/atlas-ui/clipboard";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import { useMediaQuery } from "@/lib/client/useMediaQuery";
import { appearancesUrl, defaultArmor, loadPage, setsUrl, warm } from "@/lib/wow/transmog/api";
import {
  background as backgroundOf, chrModelId, dollLeft, dollRight, dollWeapons, frameFormat, mannequinWeight, singleBody, transmogSlots,
  type TransmogGender, type TransmogRace, type TransmogSlot,
} from "@/lib/wow/transmog/model";
import { canvasBlob, composeFrame, downloadBlob } from "@/lib/wow/transmog/compose";
import { ItemPicker, SetPicker } from "./TransmogPicker";
import { TransmogFramePanel, type FrameSettings } from "./TransmogFramePanel";
import { TransmogSlotButton } from "./TransmogSlotButton";
import { TransmogStage, type StageHandle, type StageStatus } from "./TransmogStage";
import { TransmogToolbar } from "./TransmogToolbar";
import { transmogCopy } from "./transmogCopy";
import { useStageStart } from "./useStageStart";
import { useTransmogOutfit } from "./useTransmogOutfit";
import styles from "./transmog.module.css";

type Lang = "ru" | "en";

/** The studio wears the slim Library kit: gilded wardrobe plaque and buttons (see transmog.module.css). */

/**
 * Posters of the starter outfit at the default camera in the 4:5 frame
 * (transparent WebP made with the studio's own export), shown until 3D is ready.
 */
const POSTERS: Partial<Record<`${TransmogRace}-${TransmogGender}`, string>> = {
  "human-m": "/assets/wow/transmog/posters/human-m.webp",
  "human-f": "/assets/wow/transmog/posters/human-f.webp",
};

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
const phone = () => window.matchMedia("(max-width: 700px)").matches;

export function TransmogStudio({ lang, hero }: { lang: Lang; hero: ReactNode }) {
  // The model viewer script comes from its own host: open the connection with the page.
  preconnect("https://wow.zamimg.com");
  const c = transmogCopy[lang];
  const sheetId = useId();
  const stageRef = useRef<StageHandle>(null);
  const stageColumnRef = useRef<HTMLDivElement>(null);
  const outfit = useTransmogOutfit(lang), { state, patch, looks, preview, setNotice } = outfit;
  const start = useStageStart();
  const [selected, setSelected] = useState<TransmogSlot>("head");
  const [tab, setTab] = useState("items");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [slow, setSlow] = useState(false);
  const [stage, setStage] = useState<{ status: StageStatus; progress: number }>({ status: "idle", progress: 0 });
  const [paused, setPaused] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const [light, setLight] = useState({ brightness: 1, contrast: 1, shadow: 0.6 });
  const [output, setOutput] = useState<{ scale: 1 | 2; type: FrameSettings["type"] }>({ scale: 1, type: "image/png" });
  const maxScale = useMediaQuery("not all and (pointer: coarse)") ? 2 : 1, scale = Math.min(output.scale, maxScale);
  const [footerInView, setFooterInView] = useState(false);

  // Phone: the folded sheet steps aside while the site footer is on screen, so it never covers the legal line.
  useEffect(() => {
    const footer = [...document.querySelectorAll("footer")].pop();
    if (!footer || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => setFooterInView(entries.some((entry) => entry.isIntersecting)));
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  // Once 3D is ready, warm the first page of every slot and of the sets in idle time.
  useEffect(() => {
    if (stage.status !== "ready") return;
    const idle = (window as Window & { requestIdleCallback?: (callback: () => void) => number }).requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 400));
    idle(() => {
      for (const slot of transmogSlots) warm(loadPage(appearancesUrl(lang, slot, "", defaultArmor(slot, looks[slot], state.cls))));
      warm(loadPage(setsUrl(lang, "", 0)));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per model, with what is worn at that moment
  }, [lang, stage.status]);

  const share = async () => {
    try {
      await copyText(window.location.href);
      setNotice(c.copied);
    } catch {
      setNotice(c.copyFailed);
    }
  };

  /** Phone: the picker is a bottom sheet; opening it brings the stage to the top of the screen. */
  const openSheet = () => {
    setSheetOpen(true);
    if (phone()) window.requestAnimationFrame(() => stageColumnRef.current?.scrollIntoView({ block: "start", behavior: lessMotion() ? "auto" : "smooth" }));
  };
  const chooseSlot = (slot: TransmogSlot) => {
    setSelected(slot);
    setTab("items");
    openSheet();
  };

  const format = frameFormat(state.format);
  const backgroundDef = backgroundOf(state.background);
  const onStatus = useCallback((status: StageStatus, progress: number) => { if (status !== "loading") setSlow(false); setStage(previous => previous.status === status && previous.progress === progress ? previous : { status, progress }); }, []);
  const exportFrame = async () => {
    const handle = stageRef.current;
    if (!handle || exporting) return;
    const width = format.width * scale, height = format.height * scale;
    setNotice("");
    setExporting(true);
    setExportMessage(c.exporting);
    // Let the busy state paint before the viewer renders the full-size frame.
    await new Promise((resolve) => window.requestAnimationFrame(() => window.setTimeout(resolve, 0)));
    try {
      const model = await handle.capture(width, height);
      const root = document.documentElement;
      const heading = document.querySelector("h1");
      const canvas = await composeFrame({
        width, height, background: backgroundDef, model, ...light, title: state.title.trim(), subtitle: state.subtitle.trim(), mark: state.mark,
        displayFont: heading ? getComputedStyle(heading).fontFamily : "Georgia, serif",
        uiFont: getComputedStyle(root).fontFamily || "sans-serif",
      });
      const blob = await canvasBlob(canvas, output.type);
      const extension = blob.type === "image/webp" ? "webp" : "png";
      downloadBlob(blob, `gildra-transmog-${state.format}-${width}x${height}.${extension}`);
      const saved = c.exported(`${width}×${height}`);
      setExportMessage(output.type === "image/webp" && extension !== "webp" ? `${saved}. ${c.webpFallback}` : saved);
    } catch {
      setExportMessage(c.exportFailed);
    } finally {
      setExporting(false);
    }
  };

  // Keyboard: / search, [ ] previous/next slot, Z (or Ctrl+Z) undo, H hide slot, Esc folds the phone sheet.
  const keysRef = useRef<(event: KeyboardEvent) => void>(() => undefined);
  const onKeys = (event: KeyboardEvent) => {
    if (event.key === "Escape" && sheetOpen && phone()) { setSheetOpen(false); return; }
    if (event.altKey || typing(event.target)) return;
    const ctrl = event.ctrlKey || event.metaKey;
    const order = [...dollLeft, ...dollRight, ...dollWeapons];
    if (event.key === "/" && !ctrl) {
      // On this page "/" searches appearances; Ctrl+K still opens the site search.
      event.preventDefault();
      event.stopImmediatePropagation();
      setTab("items");
      openSheet();
      window.requestAnimationFrame(() => document.querySelector<HTMLInputElement>("[data-transmog-search]")?.focus());
    } else if ((event.key === "[" || event.key === "]") && !ctrl) {
      event.preventDefault();
      const index = order.indexOf(selected);
      setSelected(order[(index + (event.key === "]" ? 1 : order.length - 1)) % order.length]);
      setTab("items");
    } else if (event.key.toLowerCase() === "z" || event.code === "KeyZ") {
      if (event.shiftKey) return;
      event.preventDefault();
      outfit.undo();
    } else if ((event.key.toLowerCase() === "h" || event.code === "KeyH") && !ctrl) {
      event.preventDefault();
      outfit.hide(selected);
    }
  };
  useEffect(() => { keysRef.current = onKeys; });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => keysRef.current(event);
    window.addEventListener("keydown", listener, { capture: true });
    return () => window.removeEventListener("keydown", listener, { capture: true });
  }, []);

  const slotButton = (slot: TransmogSlot, compact = false) => (
    <TransmogSlotButton key={slot} lang={lang} slot={slot} outfit={outfit} selected={selected === slot} compact={compact} panelId={sheetId} onClick={() => chooseSlot(slot)} />
  );

  const stageLabel = c.stage([c.races[state.race], singleBody(state.race) ? null : state.gender === "f" ? c.female : c.male, state.cls ? c.classes[state.cls] : null].filter(Boolean).join(", "));
  useEffect(() => {
    if (stage.status !== "loading") return;
    const timer = window.setTimeout(() => setSlow(true), 15_000);
    return () => window.clearTimeout(timer);
  }, [stage.status]);
  const ready3d = stage.status === "ready";
  const poster = !outfit.edited && state.format === "4x5" ? POSTERS[`${state.race}-${state.gender}`] ?? null : null;
  const frameSettings: FrameSettings = { format: state.format, background: state.background, pose: state.pose, ...light, title: state.title, subtitle: state.subtitle, mark: state.mark, ...output };

  return (
    <section className={styles.studio} aria-label={c.title} data-transmog-ready={outfit.ready || undefined} data-sheet-open={sheetOpen || undefined}
      data-footer-in-view={footerInView || undefined}>
      <div className={styles.head}>
        {hero}
        <TransmogToolbar lang={lang} outfit={outfit} onShare={() => void share()}
          download={{ ready: ready3d, busy: exporting, label: output.type === "image/webp" ? "WebP" : "PNG", size: `${format.width * scale}×${format.height * scale}`, onClick: () => void exportFrame() }} />
      </div>
      <p className={styles.notice} role="status" aria-live="polite">{exporting ? c.exporting : outfit.notice || exportMessage}</p>

      <div className={styles.wardrobe} style={{ "--stage-aspect": String(format.width / format.height) } as CSSProperties}>
        <div className={styles.dollPane}>
          <div className={styles.doll}>
            <div className={styles.dollColumn}>{dollLeft.map((slot) => slotButton(slot))}</div>
            <div className={styles.stageColumn} ref={stageColumnRef}>
              <TransmogStage ref={stageRef} requested={start.requested} modelId={chrModelId(state.race, state.gender)} items={outfit.items} pose={state.pose} paused={paused}
                aspect={format.width / format.height} background={backgroundDef} {...light} label={stageLabel} poster={poster} onStatus={onStatus} onBusy={outfit.onBusy}>
                {state.title || state.subtitle ? (
                  <span className={styles.caption} aria-hidden="true">
                    {state.subtitle ? <span className={styles.captionSubtitle}>{state.subtitle}</span> : null}
                    {state.title ? <span className={styles.captionTitle}>{state.title}</span> : null}
                  </span>
                ) : null}
                {state.mark ? <span className={styles.mark} aria-hidden="true">WOWARCANA.COM</span> : null}
                {stage.status === "loading" ? (
                  <div className={styles.loader} data-over-poster={poster ? "" : undefined} role="status" data-stage-pill>
                    <span className={styles.loaderRing} style={{ "--progress": `${Math.max(3, stage.progress)}%` } as CSSProperties} aria-hidden="true" />
                    <span className={styles.loaderText}>{c.loadingPart(stage.progress)}</span>
                    {slow && <AtlasButton size="sm" onClick={() => stageRef.current?.retry()}>{c.retry}</AtlasButton>}
                  </div>
                ) : null}
                {preview && ready3d ? <p className={styles.stagePill} data-preview-pill>{c.trying(preview.look.name)}</p> : null}
                {stage.status === "idle" && start.manual ? (
                  <div className={styles.stageOverlay} data-stage-overlay="idle">
                    <div className={styles.loadBox}>
                      <AtlasButton variant="primary" onClick={() => start.request()} data-transmog-load>{c.openStudio}</AtlasButton>
                      <p className={styles.loadHint}>{c.weight(mannequinWeight(state.race, state.gender))}</p>
                    </div>
                  </div>
                ) : null}
                {stage.status === "error" ? (
                  <div className={styles.stageOverlay} data-stage-overlay="error">
                    <p className={styles.stageStatus}>{c.modelError} <AtlasButton size="sm" onClick={() => stageRef.current?.retry()}>{c.retry}</AtlasButton></p>
                  </div>
                ) : null}
                {stage.status === "unsupported" ? <div className={styles.stageOverlay} data-stage-overlay="unsupported"><p className={styles.stageStatus}>{c.noWebgl}</p></div> : null}
              </TransmogStage>
            </div>
            <div className={styles.dollColumn}>{dollRight.map((slot) => slotButton(slot))}</div>
          </div>
          <div className={styles.stageBar}>
            <div className={styles.cameraRow} data-camera="zoom" role="group" aria-label={c.camera} data-camera-controls hidden={!ready3d}>
              <AtlasButton size="sm" variant="ghost" className={styles.iconButton} onClick={() => stageRef.current?.zoom("in")} aria-label={c.zoomIn} title={`${c.zoomIn} (+)`}><ZoomIn aria-hidden /></AtlasButton>
              <AtlasButton size="sm" variant="ghost" className={styles.iconButton} onClick={() => stageRef.current?.zoom("out")} aria-label={c.zoomOut} title={`${c.zoomOut} (−)`}><ZoomOut aria-hidden /></AtlasButton>
            </div>
            <div className={styles.weaponRow} role="group" aria-label={c.weapons}>{dollWeapons.map((slot) => slotButton(slot))}</div>
            <div className={styles.slotStrip} role="group" aria-label={c.tabs.items}>{transmogSlots.map((slot) => slotButton(slot, true))}</div>
            <div className={styles.cameraRow} data-camera="view" role="group" aria-label={c.camera} hidden={!ready3d}>
              <AtlasButton size="sm" variant="ghost" className={styles.iconButton} onClick={() => stageRef.current?.resetCamera()} aria-label={c.resetCamera} title={`${c.resetCamera} (Home)`}><LocateFixed aria-hidden /></AtlasButton>
              <AtlasButton size="sm" variant="ghost" className={styles.iconButton} onClick={() => setPaused((value) => !value)} aria-pressed={paused} aria-label={paused ? c.play : c.pause} title={paused ? c.play : c.pause}>{paused ? <Play aria-hidden /> : <Pause aria-hidden />}</AtlasButton>
            </div>
          </div>
        </div>

        <div className={styles.panel} id={sheetId} data-sheet={sheetOpen ? "open" : "closed"}
          onFocusCapture={(event) => { if (!sheetOpen && phone() && !(event.target as HTMLElement).closest("[data-sheet-handle], [role=tab]")) openSheet(); }}>
          <button type="button" className={styles.sheetHandle} data-sheet-handle aria-expanded={sheetOpen} aria-controls={sheetId} onClick={() => (sheetOpen ? setSheetOpen(false) : openSheet())}>
            <span className={styles.grabber} aria-hidden="true" />
            <AtlasHidden>{sheetOpen ? c.closePicker : c.openPicker}</AtlasHidden>
          </button>
          <AtlasTabs label={c.title} value={tab} onChange={(id) => { setTab(id); openSheet(); }} className={styles.tabs} tabs={[
            { id: "items", label: c.tabs.items, content: <ItemPicker lang={lang} slot={selected} cls={state.cls} current={looks[selected]} hidden={state.hidden.includes(selected)}
              onPick={(look) => outfit.pick(selected, look)} onToggleHidden={() => outfit.hide(selected)} onRemove={() => outfit.pick(selected, undefined)}
              onPreview={(look) => { if (!look || ready3d && looks[selected]?.appearanceId !== look.appearanceId) outfit.tryOn(selected, look); }} /> },
            { id: "sets", label: c.tabs.sets, content: <SetPicker lang={lang} cls={state.cls} wearing={outfit.wearingSet} onWear={(entry) => void outfit.wear(entry.id)} /> },
            { id: "frame", label: c.tabs.frame, content: <TransmogFramePanel lang={lang} settings={frameSettings} maxScale={maxScale}
              onChange={(change) => {
                const { brightness, contrast, shadow, scale, type, ...rest } = change;
                if (brightness !== undefined || contrast !== undefined || shadow !== undefined) setLight((previous) => ({ brightness: brightness ?? previous.brightness, contrast: contrast ?? previous.contrast, shadow: shadow ?? previous.shadow }));
                if (scale !== undefined || type !== undefined) setOutput((previous) => ({ scale: scale ?? previous.scale, type: type ?? previous.type }));
                if (Object.keys(rest).length) patch(rest);
              }} /> },
          ]} />
        </div>
      </div>
    </section>
  );
}
