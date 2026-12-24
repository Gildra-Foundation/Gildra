"use client";

import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle, RefreshCw, RotateCcw } from "lucide-react";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import type { CharacterAppearanceProfile } from "@/lib/wow/characterAudit";
import type { Lang } from "@/lib/i18n";
import { requestJson } from "@/lib/client/request";
import { aspectOf, characterOptions, ModelStage, type ModelFrame } from "@/lib/wow/modelStage";
import { loadZamViewerScript, prepareZamViewer, webglAvailable, ZAM_CONTENT_PATH, ZAM_MODEL_TYPE, type WowViewer } from "@/lib/wow/zamModelViewer";
import { captureViewer, pauseViewer } from "@/lib/wow/transmog/viewer";
import { characterPageCopy } from "./characterPageCopy";
import styles from "./characterEquipment.module.css";

export type ModelViewerStatus = "loading" | "ready" | "error";
type ViewerProps = {
  lang?: Lang;
  appearance: Pick<CharacterAppearanceProfile,"presetId"|"modelId"|"modelItems"|"customizations">;
  classic?: boolean;
  onStill?: (src:string|null)=>void;
  characterName: string;
  characterSlug: string;
  /** Where the equipment display ids come from (a public profile has its own endpoint). */
  modelItemsUrl?: string;
  onStatus?: (status: ModelViewerStatus) => void;
};

/** The whole character above the toggle, with a little room for the weapons at the sides. */
const FRAME: ModelFrame = { base: { distance: 6, zenith: 1.52, azimuth: -1.57 }, fill: 0.74, minAspect: 0.76 };
const newStage = () => new ModelStage({ zoomMin: 0.4, zoomMax: 1.8, zoomStep: 1.15, zoomInKeys: ["+", "="], zoomOutKeys: ["-"] });

/** The character's 3D model in its current equipment. Mounted only when the reader asks for it (the viewer
 * downloads several megabytes and draws every frame) and destroyed when they close it. */
export function CharacterModelViewer({ classic=false, appearance, characterName, characterSlug, modelItemsUrl, lang = "ru", onStatus, onStill }: ViewerProps) {
  const copy = characterPageCopy(lang);
  const imported = appearance.presetId.startsWith("battlenet-");
  const hostRef = useRef<HTMLDivElement>(null);
  const [stage] = useState(newStage);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<ModelViewerStatus>("loading");

  useEffect(() => { onStatus?.(status); }, [onStatus, status]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    host.replaceChildren();

    const boot = async () => {
      if (!webglAvailable()) throw new Error("WebGL unavailable");
      await prepareZamViewer();
      const contentPath = classic ? ZAM_CONTENT_PATH+"classic/" : ZAM_CONTENT_PATH;
      const equipment = async () => {
        if (!imported) return appearance.modelItems;
        const { modelItems } = await requestJson<{ modelItems?: Array<[number, number]> }>(modelItemsUrl ?? `/api/wow/characters/${encodeURIComponent(characterSlug)}/model-items?locale=${lang}`, { cache: "no-store", timeoutMs: 60_000 });
        return modelItems ?? [];
      };
      // Fetch independent resources together while the viewer script initializes.
      const [modelItems, options] = await Promise.all([
        equipment(), characterOptions(appearance.modelId, { contentPath, chosen: appearance.customizations }), loadZamViewerScript(),
      ]);
      if (cancelled) return;
      await stage.open(host, {
        aspect: aspectOf(host),
        contentPath,
        hd: !classic,
        models: { id: appearance.modelId, type: ZAM_MODEL_TYPE.character },
        charCustomization: { options },
        items: modelItems.map((item) => [...item]),
        wheelEventValidation: stage.wheelZooms,
      }, { frame: FRAME, isCancelled: () => cancelled, quietMs: imported ? 1500 : 400 });
      if (cancelled) return;
      if (process.env.NODE_ENV !== "production") (window as unknown as { __characterViewer?: WowViewer | null }).__characterViewer = stage.viewer;
      stage.resize(host);
      if (lessMotion()) pauseViewer(stage.viewer, true);
      setStatus("ready");
    };

    boot().catch(() => {
      if (!cancelled) setStatus("error");
    });

    return () => {
      cancelled = true;
      stage.close(host);
    };
  }, [attempt, classic, appearance.customizations, appearance.modelId, appearance.modelItems, characterSlug, imported, lang, modelItemsUrl, stage]);

  // The account can release WebGL after making a static portrait for imports.
  useEffect(()=>{
    const host=hostRef.current;
    if (!onStill || !host || status!=="ready") return;
    let cancelled=false;
    const scale=Math.min(2,960/Math.max(1,host.clientHeight));
    captureViewer(stage.viewer,host.clientWidth*scale,host.clientHeight*scale)
      .then(image=>{if (!cancelled) onStill(image.src);})
      .catch(()=>{if (!cancelled) onStill(null);});
    return ()=>{cancelled=true;};
  },[status,onStill,stage]);

  // Keep the drawing buffer the size of the stage.
  useEffect(() => {
    const host = hostRef.current;
    if (!host || status !== "ready") return;
    const observer = new ResizeObserver(() => stage.resize(host, FRAME));
    observer.observe(host);
    return () => observer.disconnect();
  }, [stage, status]);

  return (
    <div
      className={styles.viewer}
      data-model-state={status}
      role="group"
      aria-label={`${copy.model3d}: ${characterName}`}
      tabIndex={status === "ready" ? 0 : -1}
      onKeyDown={stage.onKeyDown}
      {...stage.grab}
    >
      <div ref={hostRef} className={styles.viewerHost} role="img" aria-label={characterName} aria-hidden={status !== "ready"} />
      {status === "ready" ? <div className={styles.touchShield} aria-hidden="true" {...stage.touch} /> : null}
      {status === "ready" ? <button type="button" className={styles.viewerReset} onClick={stage.reset} aria-label={copy.modelReset} title={copy.modelReset}><RotateCcw aria-hidden="true" /></button> : null}
      {status === "loading" ? <span className={styles.viewerBusy} role="status"><LoaderCircle aria-hidden="true" className={styles.spin} /><AtlasHidden>{copy.modelLoading}</AtlasHidden></span> : null}
      {status === "error" ? <span className={styles.viewerError} role="alert">
        <span>{copy.modelError}</span>
        <button type="button" onClick={() => { setStatus("loading"); setAttempt((value) => value + 1); }}><RefreshCw aria-hidden="true" />{copy.retry}</button>
      </span> : null}
    </div>
  );
}
