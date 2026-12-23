"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { copyText } from "@gildra/atlas-ui/clipboard";
import type { Lang } from "@/lib/i18n-paths";
import { usePartyRole } from "../../shared/dungeons/useDungeonSave";
import { briefCopy } from "../briefCopy";
import s from "./raid.module.css";

/** The orders of one fight for the raid chat, only the lines the chosen role sees. */
export function CopyTactics({ lang, title, lines }: { lang: Lang; title: string; lines: { role?: string; text: string }[] }) {
  const [status, set] = useState<{ text: string; ok: boolean }>();
  const [role] = usePartyRole();
  const c = briefCopy[lang];
  const text = [title, ...lines.filter(line => role === "all" || !line.role || line.role === role).map(line => "• " + line.text)].join("\n");
  const copied = status?.text === text && status.ok;
  return <>
    <AtlasButton size="sm" icon={copied ? <Check /> : <Copy />} onClick={async () => {
      try {
        await copyText(text);
        set({ text, ok: true });
      } catch { set({ text, ok: false }); }
    }}><span aria-live="polite" data-copy="">{copied ? c.copied : c.copy}</span></AtlasButton>
    {status?.text === text && !status.ok && <label className={s.fallback}>{c.fallback}
      <textarea readOnly value={text} rows={5} onFocus={event => event.currentTarget.select()} /></label>}
  </>;
}
