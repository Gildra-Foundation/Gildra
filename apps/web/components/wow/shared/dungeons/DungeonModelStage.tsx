"use client";
import { dungeonText } from "./dungeonCopy";
import { useEffect, useRef, useState } from "react";
import { Minus, Pause, Play, Plus, RotateCcw, RotateCw, Scan } from "lucide-react";
import { lessMotion } from "@gildra/atlas-ui/motionPreference";
import type { Lang } from "@/lib/i18n-paths";
import { createZamViewer, prepareZamViewer, loadZamViewerScript, waitForZamViewer, wakeViewerLoop,
  webglAvailable, ZAM_CONTENT_PATH, ZAM_MODEL_TYPE, type WowViewer } from "@/lib/wow/zamModelViewer";
import { pauseViewer, resizeViewer, setViewerPose } from "@/lib/wow/transmog/viewer";
import { animationLabel, availableAnimations, shortcuts, type AnimatedActor } from "./dungeonAnimations";
import { DungeonPortrait } from "./DungeonPortrait";
import styles from "./dungeonModel.module.css";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";

type Props = { retail?: boolean; display: number; label: string; portrait: string; lang: Lang; loaded: (ready: boolean) => void };
type Camera = { distance: number; zenith: number; azimuth: number };

export default function DungeonModelStage({ retail, display, lang, label, portrait, loaded }: Props) {
  const ru = lang === "ru";
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<WowViewer | null>(null);
  const home = useRef<Camera | null>(null);
  const [animations, setAnimations] = useState<string[]>([]);
  const [pose, setPose] = useState("");
  const [paused, pause] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "unsupported">("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (status !== "ready") return;
    const sync = () => pauseViewer(viewer.current, paused || document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [paused, status]);

  useEffect(() => {
    const node = host.current!;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    function lost() {
      if (cancelled) return;
      cancelled = true;
      dispose();
      setStatus("error");
      loaded(true);
    }
    node.addEventListener("webglcontextlost", lost, true);
    function dispose() {
      node.removeEventListener("webglcontextlost", lost, true);
      observer?.disconnect();
      const canvas = node.querySelector("canvas");
      const gl = canvas?.getContext("webgl2") ?? canvas?.getContext("webgl");
      viewer.current?.destroy?.();
      if (gl && !gl.isContextLost()) gl.getExtension("WEBGL_lose_context")?.loseContext();
      viewer.current = null;
      node.replaceChildren();
    }
    async function boot() {
      if (!webglAvailable()) { setStatus("unsupported"); loaded(true); return; }
      await prepareZamViewer();
      if (cancelled) return;
      await loadZamViewerScript();
      if (cancelled) return;
      const view = createZamViewer(node, { contentPath: retail ? ZAM_CONTENT_PATH : ZAM_CONTENT_PATH + "classic/", hd: true,
        aspect: node.clientWidth / Math.max(node.clientHeight, 1), models: { type: ZAM_MODEL_TYPE.npc, id: display } });
      viewer.current = view;
      await waitForZamViewer(view, { isCancelled: () => cancelled, quietMs: 400, stallMs: 12000, capMs: 45000 });
      if (cancelled) return;
      const renderer = view.renderer;
      const names = availableAnimations(renderer?.actors?.[0] as AnimatedActor | undefined);
      if (!renderer || !node.querySelector("canvas") || !names.length || !renderer.distance) throw Error("No playable model");
      renderer.distance *= 1.18;
      home.current = { distance: renderer.distance, zenith: renderer.zenith, azimuth: renderer.azimuth };
      const start = names.includes("Stand") ? "Stand" : names[0];
      setAnimations(names);
      setPose(start);
      setViewerPose(view, start);
      pause(lessMotion());
      pauseViewer(view, lessMotion());
      observer = new ResizeObserver(() => {
        const scale = Math.min(navigator.hardwareConcurrency <= 4 ? 1.25 : 2, window.devicePixelRatio || 1, 2000 / Math.max(node.clientWidth, node.clientHeight));
        resizeViewer(view, node.clientWidth * scale, node.clientHeight * scale);
      });
      observer.observe(node);
      setStatus("ready");
      loaded(true);
    }
    boot().catch(() => { if (!cancelled) { dispose(); setStatus("error"); loaded(true); } });
    return () => { cancelled = true; dispose(); };
  }, [retail, display, attempt, loaded]);

  function play(name: string) {
    setPose(name);
    pause(false);
    pauseViewer(viewer.current, false);
    setViewerPose(viewer.current, name);
  }
  function camera(turn: number, zoom = 1) {
    const r = viewer.current?.renderer;
    if (!r || !home.current) return;
    if (!turn && zoom === 1) Object.assign(r, home.current);
    else {
      r.azimuth += turn;
      r.distance = Math.max(home.current.distance / 4, Math.min(home.current.distance * 2, r.distance * zoom));
    }
    wakeViewerLoop(viewer.current);
  }
  const motion = paused ? (dungeonText(ru).play) : (dungeonText(ru).pause);
  return <>
    <div ref={host} className={styles.host} aria-label={label} role="img" data-viewer={status} />
    {status === "ready" && <div className={styles.controls}>
      <div className={styles.row}>
        {shortcuts(animations).map(name => <button type="button" key={name} onClick={() => play(name)}
          aria-pressed={name === pose}>{animationLabel(name, lang)}</button>)}
      </div>
      <div className={styles.row}>
        <AtlasSelect aria-label={dungeonText(ru).allAnimations} value={pose} onChange={event => play(event.target.value)}>
          {animations.map(name => <option value={name} key={name}>{animationLabel(name, lang)}</option>)}
        </AtlasSelect>
        <button type="button" title={motion} aria-label={motion} onClick={() => {
          pauseViewer(viewer.current, !paused); pause(!paused);
        }}>{paused ? <Play /> : <Pause />}</button>
        <div className={styles.camera}>
          <button type="button" aria-label={dungeonText(ru).rotateLeft} onClick={() => camera(-Math.PI / 6)}><RotateCcw /></button>
          <button type="button" aria-label={dungeonText(ru).zoomOut} onClick={() => camera(0, 1.2)}><Minus /></button>
          <button type="button" aria-label={dungeonText(ru).resetCamera} onClick={() => camera(0)}><Scan /></button>
          <button type="button" aria-label={dungeonText(ru).zoomIn} onClick={() => camera(0, 1 / 1.2)}><Plus /></button>
          <button type="button" aria-label={dungeonText(ru).rotateRight} onClick={() => camera(Math.PI / 6)}><RotateCw /></button>
        </div>
      </div>
    </div>}
    {(status === "unsupported" || status === "error") && <div className={styles.loading} role="status">
      <DungeonPortrait src={portrait} size={112} shape="circle" />
      {status === "unsupported" ? (dungeonText(ru).requiresWebGL) : <>
        {dungeonText(ru).modelUnavailable}
        <button type="button" onClick={() => { setStatus("loading"); loaded(false); retry(n => n + 1); }}>{dungeonText(ru).retry}</button>
      </>}
    </div>}
  </>;
}
