"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import clsx from "clsx";
import { useGlide } from "./AtlasGlide";
import { settle, stepBetween } from "./motion";
import styles from "./AtlasTabs.module.css";

export type AtlasTab = {
  id: string;
  label: ReactNode;
  content: ReactNode;
  /** A quiet number after the name. */
  count?: ReactNode;
};

/**
 * Two to six views of the same thing: difficulties, roles, seasons. Every panel stays in the HTML, arrows move between
 * the tabs. To filter one list take `AtlasSegmented`.
 */
export function AtlasTabs({ tabs, label, defaultTab, value, variant = "underline", orientation = "horizontal", className, onChange }: {
  /** The views in their order. */
  tabs: AtlasTab[];
  label: string;
  /** `id` of the tab that is open first; the first one unless given. */
  defaultTab?: string;
  /** `id` of the open tab when the page holds the choice, together with `onChange`. */
  value?: string;
  /** `segmented` is a compact group for two to four short names. */
  variant?: "underline" | "segmented";
  /** `vertical` puts the names one under another. */
  orientation?: "horizontal" | "vertical";
  className?: string;
  /** Gets the `id` of the chosen tab. */
  onChange?: (id: string) => void;
}) {
  const base = useId();
  const [own, setActive] = useState(defaultTab && tabs.some((tab) => tab.id === defaultTab) ? defaultTab : tabs[0]?.id);
  const active = value !== undefined && tabs.some((tab) => tab.id === value) ? value : own;
  const listRef = useRef<HTMLDivElement>(null);
  useGlide(listRef, '[aria-selected="true"]');
  const shown = useRef(active);
  useLayoutEffect(() => {
    const from = shown.current;
    shown.current = active;
    const panel = from === active ? null : listRef.current?.parentElement?.querySelector(":scope > [role=tabpanel]:not([hidden])");
    if (panel) settle(panel, { direction: stepBetween(tabs.map((tab) => tab.id), from, active) });
  }, [active, tabs]);

  const select = (id: string, focus = false) => {
    setActive(id);
    onChange?.(id);
    if (focus) listRef.current?.querySelector<HTMLButtonElement>(`[data-tab="${CSS.escape(id)}"]`)?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.id === active);
    const nextKey = orientation === "vertical" ? "ArrowDown" : "ArrowRight";
    const previousKey = orientation === "vertical" ? "ArrowUp" : "ArrowLeft";
    const target = event.key === nextKey ? (index + 1) % tabs.length
      : event.key === previousKey ? (index - 1 + tabs.length) % tabs.length
        : event.key === "Home" ? 0
          : event.key === "End" ? tabs.length - 1
            : -1;
    if (target < 0) return;
    event.preventDefault();
    select(tabs[target].id, true);
  };

  return (
    <div className={clsx(styles.tabs, styles[variant], className)}>
      <div ref={listRef} className={styles.list} role="tablist" aria-label={label} aria-orientation={orientation} onKeyDown={onKeyDown}>
        {tabs.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              data-tab={tab.id}
              className={styles.tab}
              onClick={() => select(tab.id)}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined ? <small className={styles.count}>{tab.count}</small> : null}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} role="tabpanel" id={`${base}-panel-${tab.id}`} aria-labelledby={`${base}-tab-${tab.id}`} hidden={tab.id !== active} tabIndex={0} className={styles.panel} data-tab-panel={tab.id}>
          {tab.content}
        </div>
      ))}
    </div>
  );
}
