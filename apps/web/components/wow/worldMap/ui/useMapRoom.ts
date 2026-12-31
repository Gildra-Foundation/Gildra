import { useEffect, useState, type RefObject } from "react";
import type { Farsight } from "@gildra/farsight/Farsight";
import type { Insets } from "@gildra/farsight/types";
import { measureInsets } from "./layout";

export function stageInsets(stage: HTMLElement | null, dock: HTMLElement | null, tools: HTMLElement | null): Insets {
  const base = measureInsets(stage, stage?.querySelector("header") ?? null, dock, tools);
  const box = stage?.querySelector("[data-map-locator]")?.getBoundingClientRect();
  return box && box.width > 0 ? { ...base, corner: { width: box.width + 12, height: box.height + 12 } } : base;
}

export function useMapRoom(ready: boolean, stage: RefObject<HTMLElement | null>, dock: RefObject<HTMLElement | null>,
  tools: RefObject<HTMLElement | null>, engineRef: RefObject<Farsight | null>) {
  // The free stretch of the stage between the title column and the tools (fractions): the divider's tags keep inside it.
  const [room, setRoom] = useState<readonly [number, number]>([0, 1]);
  // Panels change size: the engine fits maps into what stays free.
  useEffect(() => {
    const engine = engineRef.current, el = stage.current;
    if (!ready || !engine || !el) return;
    const update = () => {
      const next = stageInsets(el, dock.current, tools.current), width = el.clientWidth;
      engine.setOptions({ insets: next });
      if (width) setRoom((was) => { const free = [next.left / width, 1 - next.right / width] as const; return Math.abs(free[0] - was[0]) + Math.abs(free[1] - was[1]) < 1e-3 ? was : free; });
    };
    update();
    const observer = new ResizeObserver(update);
    // The dock spans the stage and never moves; its panels come, go and change height.
    const panels = () => { observer.disconnect(); for (const panel of [el.querySelector("header"), ...(dock.current?.children ?? [])]) if (panel) observer.observe(panel); };
    panels();
    const docked = new MutationObserver(() => { panels(); update(); });
    if (dock.current) docked.observe(dock.current, { childList: true });
    // The cookie notice lifts the dock by a property written on the stage; the overview inset comes and goes.
    const lifted = new MutationObserver(update);
    lifted.observe(el, { attributes: true, attributeFilter: ["style"], childList: true });
    return () => { observer.disconnect(); docked.disconnect(); lifted.disconnect(); };
  }, [ready, stage, engineRef, tools, dock]);
  return room;
}
