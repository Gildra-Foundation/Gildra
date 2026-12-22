"use client";
import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { settle } from "@gildra/atlas-ui/motion";
import type { Lang } from "@/lib/i18n-paths";
import { BossStrip } from "../../shared/BossStrip";
import { dungeonGuideCopy } from "../dungeonGuideCopy";
import { updateGuide, useGuideQuery } from "../guideQuery";
import { raidEncounters } from "../instanceData";
import { bossOrder } from "./interiors";
import type { RaidId } from "./raidInfo";
import { tactics } from "./tactics";

export const raidBossName = (boss: string, lang: Lang) => lang === "ru" ? tactics[boss].ru : boss;

/** The boss the page is open on: `?boss=3`, or the first one met. */
export function useRaidBoss(slug: RaidId) {
  const requested = Number(useGuideQuery().get("boss")) - 1;
  return raidEncounters[slug][requested] ? requested : bossOrder(slug)[0];
}

/** Opens a boss under the map; from deep in the text or from the map the page goes to it. */
export function openRaidBoss(index: number, follow: boolean) {
  updateGuide({ boss: String(index + 1) }, "bosses");
  const start = document.getElementById("bosses");
  if (start && (follow || start.getBoundingClientRect().top < 0)) start.scrollIntoView({ block: "start" });
}

const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export function RaidStrip({ slug, lang }: { slug: RaidId; lang: Lang }) {
  const current = useRaidBoss(slug);
  const t = dungeonGuideCopy[lang];
  return <BossStrip label={t.bosses} current={String(current)} map={{ href: "#route", label: t.map }}
    items={bossOrder(slug).map(index => ({ id: String(index), href: `?boss=${index + 1}#bosses`, name: raidBossName(raidEncounters[slug][index], lang) }))}
    onSelect={(id, event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      openRaidBoss(Number(id), false);
    }} />;
}

/** One boss of the raid. The others stay in the page's HTML, out of sight. */
export function RaidFight({ slug, index, className, children }: { slug: RaidId; index: number; className?: string; children: ReactNode }) {
  const open = useRaidBoss(slug) === index;
  const root = useRef<HTMLElement>(null);
  const shown = useRef(open);
  useLayoutEffect(() => {
    if (open && !shown.current && root.current) settle(root.current);
    shown.current = open;
  }, [open]);
  return <article ref={root} id={`boss-${index + 1}`} className={className} hidden={!open} aria-labelledby={`boss-${index + 1}-name`}>{children}</article>;
}
