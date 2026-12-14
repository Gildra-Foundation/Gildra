import { useEffect, useRef, useState, type RefObject } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { Copy, ExternalLink, Minus, Plus, RotateCcw } from "lucide-react";
import { translate, type Language } from "./guideCopy";
import type { MdtNode } from "@/lib/data/wow/mythicReview.types";
import { pullPosition } from "./pullMapModel";
import s from "./guide.module.css";

export function RouteLine({ pulls, floor }: { pulls: MdtNode[][]; floor: number }) {
  return (
    <svg className={s.path} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {pulls.slice(1).map((g, i) => {
        const a = pullPosition(pulls[i], floor),
          b = pullPosition(g, floor);
        return a && b && <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  );
}
export function RouteTools({
  root,
  locale,
  zoom,
  setZoom,
  active,
  reveal,
  image,
  authored,
  line,
  toggle,
  filters,
  filter,
  choose,
}: {
  root: RefObject<HTMLElement | null>;
  locale: Language;
  zoom: number;
  setZoom: (z: number) => void;
  active: number;
  reveal: (i: number) => void;
  image: string;
  authored: boolean;
  line: boolean;
  toggle: () => void;
  filters: string[];
  filter: number;
  choose: (i: number) => void;
}) {
  const t = translate(locale),
    [copied, copy] = useState(false);
  const drag = useRef<{ x: number; y: number; left: number; top: number; node: HTMLElement } | null>(null);
  function scale(z: number) {
    setZoom(Math.max(100, Math.min(400, z)));
    requestAnimationFrame(() => reveal(active));
  }
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    function start(e: PointerEvent) {
      const target = e.target as HTMLElement,
        view = target.closest<HTMLElement>("[data-map-viewport]");
      if (!view || e.pointerType !== "mouse" || e.button !== 0 || target.closest("button,a")) return;
      e.preventDefault();
      view.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, left: view.scrollLeft, top: view.scrollTop, node: view };
    }
    function move(e: PointerEvent) {
      const d = drag.current;
      if (d && d.node.hasPointerCapture(e.pointerId))
        d.node.scrollTo(d.left + d.x - e.clientX, d.top + d.y - e.clientY);
    }
    function end() {
      drag.current = null;
    }
    node.addEventListener("pointerdown", start);
    node.addEventListener("pointermove", move);
    node.addEventListener("lostpointercapture", end);
    return () => {
      node.removeEventListener("pointerdown", start);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("lostpointercapture", end);
    };
  }, [root]);
  useEffect(() => {
    const timer = setTimeout(() => copy(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div
      className={s.bar}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLSelectElement || e.ctrlKey || e.metaKey) return;
        if (["+", "=", "-", "0"].includes(e.key)) {
          e.preventDefault();
          scale(e.key === "0" ? 100 : zoom + (e.key === "-" ? -25 : 25));
        }
      }}
    >
      <AtlasButton
        data-pull-art-control="icon"
        size="sm"
        aria-label={t("Zoom out", "Отдалить")}
        disabled={zoom === 100}
        onClick={() => scale(zoom - 25)}
      >
        <Minus size={16} />
      </AtlasButton>
      <output>{zoom}%</output>
      <AtlasButton
        data-pull-art-control="icon"
        size="sm"
        aria-label={t("Zoom in", "Приблизить")}
        disabled={zoom === 400}
        onClick={() => scale(zoom + 25)}
      >
        <Plus size={16} />
      </AtlasButton>
      <AtlasButton
        data-pull-art-control="icon"
        size="sm"
        aria-label={t("Reset zoom", "Сбросить масштаб")}
        onClick={() => scale(100)}
      >
        <RotateCcw size={16} />
      </AtlasButton>
      {authored && (
        <AtlasButton size="sm" aria-pressed={line} onClick={toggle}>
          {t("Path", "Путь")}
        </AtlasButton>
      )}
      <select aria-label={t("Map markers", "Метки карты")} value={filter} onChange={(e) => choose(+e.target.value)}>
        {filters.map((v, i) => (
          <option value={i} key={i}>
            {v}
          </option>
        ))}
      </select>
      <AtlasButton
        size="sm"
        icon={<Copy size={16} />}
        onClick={async () => {
          const url = new URL(location.href);
          url.hash = "pull-" + (active + 1);
          try {
            await navigator.clipboard.writeText(url.href);
            copy(true);
          } catch {
            window.prompt(t("Link", "Ссылка"), url.href);
          }
        }}
      >
        {copied ? t("Copied", "Скопировано") : t("Copy link", "Ссылка")}
      </AtlasButton>
      <a href={image} target="_blank" rel="noreferrer">
        {t("Original", "Оригинал")} <ExternalLink size={14} />
      </a>
    </div>
  );
}
