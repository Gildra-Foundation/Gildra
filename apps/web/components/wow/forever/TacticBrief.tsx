"use client";
import { useState, type ReactNode } from "react";
import { Copy, Check } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import type { Lang } from "@/lib/i18n-paths";
import { briefCopy } from "./briefCopy";
import styles from "./expedition.module.css";

export function TacticBrief({ lang, title, lines, briefLines, children }: {
  lang: Lang; title: string; lines: string[]; briefLines?: string[]; children: ReactNode;
}) {
  const [mode, change] = useState<"short" | "full">("full");
  const [status, set] = useState<{text: string; ok: boolean}>();
  const c = briefCopy[lang];
  const unique = [...new Set(lines.filter(Boolean))];
  if (!unique.length) return children;
  const rows = mode === "short" ? (briefLines ?? unique).slice(0, 3) : unique;
  const text = [title, ...rows.map(line => "• " + line)].join("\n");
  const copied = status?.text === text && status.ok;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set({text, ok: true});
    } catch {
      set({text, ok: false});
    }
  }
  return <div className={styles.brief}>
    <div className={styles.party}>
      <AtlasSegmented size="sm" aria-label={c.mode} value={mode} onValueChange={value => change(value === "short" ? "short" : "full")}
        options={[{ value: "short", label: c.short }, { value: "full", label: c.full }]} />
      <AtlasButton size="sm" icon={copied ? <Check /> : <Copy />} onClick={copy}>
        <span aria-live="polite">{copied ? c.copied : c.copy}</span>
      </AtlasButton>
    </div>
    {status?.text === text && !status.ok && <label>{c.fallback}
      <textarea readOnly value={text} rows={5} onFocus={e => e.currentTarget.select()} /></label>}
    {mode === "short" ? <ul>{rows.map(row => <li key={row}>{row}</li>)}</ul> : children}
  </div>;
}
