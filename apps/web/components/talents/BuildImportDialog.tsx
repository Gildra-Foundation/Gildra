"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Upload } from "lucide-react";
import { p } from "@/lib/i18n-paths";
import type { TalentCalculatorData } from "@/lib/talentCalculatorTypes";
import { parseBuildInput, type ImportResult, type SanitizedLoadout } from "@/lib/talentLoadoutState";
import { getTalentSpecThemeById, type TalentHeroPath } from "@/lib/talentSpecThemes";
import { heroPathName, talentCalculatorCopy, talentThemeNames, type TalentCalculatorCopy, type TalentCopyLang } from "./talentCalculatorCopy";
import { TalentDialog } from "./TalentDialog";
import panels from "./talentPanels.module.css";

type Props = {
  data: TalentCalculatorData;
  lang: TalentCopyLang;
  otherHero?: TalentHeroPath;
  onImport: (loadout: SanitizedLoadout, source?: URLSearchParams) => void;
  /** An in-game string of the other hero path: its page opens it. */
  onOtherHero: (build: string, heroId: number, pvp?: string) => void;
  onClose: () => void;
};

function problem(result: ImportResult | null, copy: TalentCalculatorCopy, otherSpec: string, otherHero: string) {
  switch (result?.kind) {
    case "empty": return copy.importEmpty;
    case "damaged": return copy.importDamaged;
    case "unknown": return copy.importUnknown;
    case "other-spec": return copy.importOtherSpec(otherSpec);
    case "other-hero": return otherHero ? copy.importOtherHero(otherHero) : "";
    default: return "";
  }
}

export function BuildImportDialog({ data, lang, otherHero, onImport, onOtherHero, onClose }: Props) {
  const copy = talentCalculatorCopy[lang];
  const [value, setValue] = useState("");
  const result = useMemo(() => value.trim() ? parseBuildInput(data, value) : null, [data, value]);
  const otherSpec = result?.kind === "other-spec" ? getTalentSpecThemeById(result.specId) : undefined;
  const otherSpecName = otherSpec ? talentThemeNames(otherSpec, lang).spec : "";
  const message = problem(result, copy, otherSpecName, otherHero ? heroPathName(otherHero, lang) : "");
  const ready = result?.kind === "ok" || (result?.kind === "other-hero" && Boolean(otherHero));
  const apply = () => {
    if (result?.kind === "ok") onImport(result.loadout, result.source);
    else if (result?.kind === "other-hero" && otherHero) onOtherHero(result.value, otherHero.id, result.pvp);
  };
  return <TalentDialog titleId="tc-import-title" heading={copy.importTitle} closeLabel={copy.closeImport} onClose={onClose} focus="textarea" data-build-import-dialog="">
    <label><span className="sr-only">{copy.importDataLabel}</span><textarea data-build-import value={value} aria-invalid={Boolean(message) || undefined} aria-describedby={message ? "tc-import-status" : undefined} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && ready) { event.preventDefault(); apply(); } }} placeholder={copy.importPlaceholder} spellCheck={false} /></label>
    {message ? <p className={panels.importError} id="tc-import-status" role="alert" data-import-state={result?.kind}>
      <span>{message}</span>
      {otherSpec && result?.kind === "other-spec" ? <Link href={p(lang, `/talents/${otherSpec.slug}?${new URLSearchParams({ build: result.value, ...(result.pvp ? { pvp: result.pvp } : {}) })}`)} prefetch={false}>{copy.openSpec(otherSpecName)}</Link> : null}
    </p> : null}
    <footer><button type="button" className={panels.button} onClick={onClose}>{copy.cancel}</button><button type="button" className={`${panels.button} ${panels.primary}`} data-build-import-apply onClick={apply} disabled={!ready}><Upload />{result?.kind === "other-hero" ? copy.switchAndLoad : copy.verifyAndLoad}</button></footer>
  </TalentDialog>;
}
