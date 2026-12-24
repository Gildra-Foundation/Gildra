"use client";

import { useEffect, useState } from "react";
import { requestJson } from "@/lib/client/request";
import type { TalentChoice } from "@/lib/talentCalculatorTypes";
import { talentDescriptionCopy } from "./talentDescriptionCopy";
import { resolvePluralForms } from "@/lib/talentText";

type DescribedTalent = Pick<TalentChoice, "description" | "name" | "spellId">;

const cache = new Map<string, string>();
const requests = new Map<string, Promise<string>>();
const placeholder = /^Описание загружается из игрового справочника/i;

/** Blizzard sometimes returns numeric tooltip substitutions instead of rendered text. */
function formatTalentDescription(description: string, locale: "ru" | "en" = "ru") {
  const units: Record<string, { ru: string; en: string }> = {
    "attack power": { ru: "силы атаки", en: "of Attack Power" },
    "spell power": { ru: "силы заклинаний", en: "of Spell Power" },
    "weapon damage": { ru: "урона оружия", en: "of Weapon Damage" },
  };
  const replacePower = (_token: string, amount: string, unit: string) => `${amount}% ${units[unit.toLowerCase()][locale]}`;
  const text = description
    .replace(/\{\{\s*(\d+(?:[.,]\d+)?)\s*%\s+of\s+(Attack Power|Spell Power|Weapon Damage)\s*\}\}/gi, replacePower)
    .replace(/\[\s*(\d+(?:[.,]\d+)?)\s*%\s+of\s+(Attack Power|Spell Power|Weapon Damage)\s*\]/gi, replacePower)
    .replace(/\{\{\s*(\d+(?:[.,]\d+)?)\s*(%)?\s*\}\}/g, (_token, amount: string, percent?: string) => `${amount}${percent ?? ""}`);
  return locale === "ru" ? resolvePluralForms(text) : text;
}

function suppliedDescription(talent: DescribedTalent) {
  const description = talent.description.trim();
  return description && !placeholder.test(description) ? description : "";
}

const cacheKey = (spellId: number | undefined, locale: "ru" | "en") => `${locale}:${spellId}`;

/** The spell's text from the game's reference, asked for once; empty when there is none. */
function requestDescription(spellId: number, locale: "ru" | "en") {
  const key = cacheKey(spellId, locale);
  const request = requests.get(key) ?? requestJson<{ description?: unknown }>(`/api/wow/talents/${spellId}/description?locale=${locale}`, { headers: { Accept: "application/json" }, timeoutMs: 5_000 })
    .then((answer) => {
      const description = typeof answer?.description === "string" ? answer.description.trim() : "";
      if (description) cache.set(key, description);
      return description;
    })
    .catch(() => "")
    .finally(() => requests.delete(key));
  requests.set(key, request);
  return request;
}

export function TalentDescription({ talent, locale = "ru" }: { talent: DescribedTalent; locale?: "ru" | "en" }) {
  const { spellId } = talent;
  const key = cacheKey(spellId, locale);
  const known = suppliedDescription(talent) || cache.get(key) || "";
  const [answer, setAnswer] = useState({ key: "", text: "" });

  useEffect(() => {
    if (known || !spellId) return;
    let active = true;
    void requestDescription(spellId, locale).then((text) => { if (active) setAnswer({ key, text }); });
    return () => { active = false; };
  }, [key, known, locale, spellId]);

  const description = known || (answer.key === key ? answer.text : "");
  const resolved = Boolean(known) || answer.key === key;
  const copy = talentDescriptionCopy[locale];
  const fallback = !spellId ? copy.thisNodeHasNo : resolved ? copy.theGameSourceHas : copy.loadingAbilityDescription;
  return <p data-description-state={description ? "ready" : resolved ? "unavailable" : "loading"}>{formatTalentDescription(description || fallback, locale)}</p>;
}
