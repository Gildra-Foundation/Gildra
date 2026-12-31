"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { Eye } from "lucide-react";
import { AtlasHidden } from "@gildra/atlas-ui/AtlasHidden";
import type { CatalogRecord } from "@/lib/api/client";
import { trackCatalogEvent } from "@/lib/catalogAnalytics";
import { loadRecordPreview } from "./loadRecordPreview";

const loadTooltip = () => import("@/components/database/DatabaseEntityTooltip").then((module) => module.EntityTooltip);
const EntityTooltip = dynamic(loadTooltip, {
  ssr: false,
  loading: () => <div className="db-tooltip-loading" data-atlas-scope aria-hidden="true"><span /></div>,
});

// A page has many row buttons but only one modal. A later choice supersedes
// both pending record fetches and the first lazy import of the dialog.
let lastChoice = 0;

type Labels = { label: string; loading: string; error: string; retry: string };

/**
 * Small icon button of a catalog row: fetches the record's in-game tooltip on
 * demand and opens it as a dialog. The dialog module loads only on hover,
 * focus or click, so rows cost no tooltip code until someone asks for one.
 */
export function RecordPreviewButton({ id, externalId, type, lang, iconSymbol, iconUrl, labels, className, errorClassName }: {
  id: string; externalId: number; type: string; lang: "en" | "ru"; iconSymbol?: string; labels: Labels; className?: string; errorClassName?: string;
  /** Icon of the row: the record endpoint carries no media URL, so the tooltip borrows it. */
  iconUrl?: string | null;
}) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [entity, setEntity] = useState<CatalogRecord | null>(null);
  const [open, setOpen] = useState(false);

  const prefetch = () => { void loadTooltip().catch(() => undefined); };
  const close = useCallback(() => setOpen(false), []);

  async function openPreview() {
    const choice = ++lastChoice;
    trackCatalogEvent("catalog_tooltip_opened", lang, { id: externalId, type });
    setState("loading");
    try {
      const [record] = await Promise.all([entity ?? loadRecordPreview(id, lang, iconUrl), loadTooltip()]);
      if (!record) throw new Error("no tooltip");
      setEntity(record);
      setState("idle");
      if (choice === lastChoice) setOpen(true);
    } catch {
      setState(choice === lastChoice ? "error" : "idle");
    }
  }

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" aria-expanded={open} aria-label={labels.label} title={labels.label}
        aria-busy={state === "loading" || undefined} data-state={state} onPointerEnter={prefetch} onFocus={prefetch} onClick={() => void openPreview()}>
        <Eye aria-hidden="true" />
      </button>
      {state === "loading" ? <AtlasHidden role="status">{labels.loading}</AtlasHidden> : null}
      {state === "error" ? <p className={errorClassName} role="alert">{labels.error} <button type="button" onClick={() => void openPreview()}>{labels.retry}</button></p> : null}
      {open && entity ? <EntityTooltip entity={entity} lang={lang} iconSymbol={iconSymbol} onClose={close} /> : null}
    </>
  );
}
