"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Check, Star } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { AtlasDisclosure } from "@gildra/atlas-ui/AtlasDisclosure";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { AtlasTabs, type AtlasTab } from "@gildra/atlas-ui/AtlasTabs";
import { regionOf, toggleKill, weekOf } from "@/lib/arcana/progress";
import { useArcana } from "@/lib/arcana/store";
import { useJournal, useWeekClock } from "@/lib/arcana/useJournal";
import type { Lang } from "@/lib/i18n-paths";
import { useDungeonStars, usePartyRole } from "../../shared/dungeons/useDungeonSave";
import { dungeonGuideCopy } from "../dungeonGuideCopy";
import { raidEncounters } from "../instanceData";
import { progressCopy } from "./progressCopy";
import type { RaidId } from "./raidInfo";
import { changeWeek, readWeeks, type Week } from "./raidProgress";
import { nextReset, regions, type Region } from "./resets";
import { tactics } from "./tactics";
import s from "./raid.module.css";

const memory = new Map<string, string>();
function read(key: string) {
  try { return memory.get(key) ?? localStorage.getItem(key); }
  catch { return memory.get(key) ?? null; }
}

function useRaidWeek(slug: RaidId) {
  const [local, set] = useState<{ region: Region; reset: number; weeks: Week[]; key: string }>();
  const [temporary, warn] = useState(false);
  const roster = raidEncounters[slug];
  useEffect(() => {
    let timer: number;
    function refresh() {
      const current = read("forever.raid.region");
      const region = (Object.keys(regions) as Region[]).find(id => id === current) ?? "EU";
      const key = "forever:weekly:v1:" + region + ":" + slug;
      const reset = nextReset(Date.now(), region);
      set({ region, key, reset, weeks: readWeeks(read(key), roster) });
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, Math.max(100, reset - Date.now() + 100));
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("forever-raid-change", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("forever-raid-change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [roster, slug]);
  const { account: { forever: hero }, status } = useArcana();
  const journal = useJournal("forever", !!hero);
  const now = useWeekClock();
  const saved = hero ? journal.data[hero.id] ?? {} : undefined;
  const book = hero && saved ? {
    region: regionOf(hero, saved), reset: weekOf(hero, saved, now).reset,
    weeks: (saved.weeks ?? []).map(week => ({ reset: week.reset, kills: roster.filter(boss => week.kills.includes(slug + "/" + boss)) })).filter(week => week.kills.length),
  } : local;
  function mark(boss: string) {
    if (!book || !roster.includes(boss)) return;
    if (hero) {
      void journal.save(hero.id, entry => toggleKill(entry, weekOf(hero, entry, Date.now()), slug + "/" + boss));
      return;
    }
    if (!local) return;
    const raw = JSON.stringify(changeWeek(readWeeks(read(local.key), roster), book.region, Date.now(), boss));
    try { localStorage.setItem(local.key, raw); memory.delete(local.key); warn(false); }
    catch { memory.set(local.key, raw); warn(true); }
    window.dispatchEvent(new Event("forever-raid-change"));
  }
  return {
    mark, region: book?.region, hero: hero?.name,
    busy: !book || (hero ? journal.status !== "ready" : status === "loading" || status === "idle"),
    kills: book?.weeks.find(week => week.reset === book.reset)?.kills ?? [],
    previous: book?.weeks.filter(week => week.reset < book.reset) ?? [],
    temporary: !hero && temporary,
    reload: hero && ["error", "conflict", "full"].includes(journal.status) ? journal.reload : undefined,
  };
}

const Week = createContext<(ReturnType<typeof useRaidWeek> & { tab: string; open: (tab: string) => void }) | null>(null);

/** The boss list with the choices that apply to all of it: the reader's role and this week's kills. */
export function RaidWeek({ slug, lang, children, roles = true }: { slug: RaidId; lang: Lang; children: ReactNode; roles?: boolean }) {
  const week = useRaidWeek(slug);
  const [stars, toggle] = useDungeonStars("forever:raids");
  const [role, change] = usePartyRole();
  const [tab, open] = useState("");
  const c = progressCopy[lang];
  const t = dungeonGuideCopy[lang];
  const roster = raidEncounters[slug];
  const favorite = stars.includes(slug);
  return <Week.Provider value={{ ...week, tab, open }}>
    <div className={s.week}>
      {roles && <AtlasSegmented aria-label={t.role} size="sm" value={role} onValueChange={change}
        options={(["all", "tank", "healer", "dps"] as const).map(value => ({ value, label: t[value] }))} />}
      <p>{week.hero && week.hero + " · "}{c.title}: <strong>{week.kills.length} / {roster.length}</strong></p>
      <AtlasButton size="sm" icon={<Star fill={favorite ? "currentColor" : "none"} />} aria-pressed={favorite} onClick={() => toggle(slug)}>{favorite ? c.saved : c.favorite}</AtlasButton>
      {week.reload && <AtlasButton size="sm" onClick={week.reload}>{c.reload}</AtlasButton>}
      {week.temporary && <small role="status">{c.memory}</small>}
      {week.previous.length > 0 && <AtlasDisclosure summary={c.history}>
        <ul>{week.previous.map(entry => <li key={entry.reset}>{new Date(entry.reset).toLocaleDateString(lang)} · {entry.kills.length} / {roster.length}: {entry.kills.map(name => lang === "ru" ? tactics[name].ru : name).join(", ")}</li>)}</ul>
      </AtlasDisclosure>}
    </div>
    <div data-party={roles ? role : undefined}>{children}</div>
  </Week.Provider>;
}

export function RaidKill({ boss, lang }: { boss: string; lang: Lang }) {
  const week = useContext(Week);
  const done = Boolean(week?.kills.includes(boss));
  return <AtlasButton size="sm" disabled={!week || week.busy} icon={<Check />} aria-pressed={done} onClick={() => week?.mark(boss)}>{progressCopy[lang][done ? "done" : "add"]}</AtlasButton>;
}

/** The details of a boss. The open tab stays open on the next boss. */
export function RaidDetails({ label, tabs }: { label: string; tabs: AtlasTab[] }) {
  const week = useContext(Week);
  return <AtlasTabs className={s.details} label={label} tabs={tabs} value={tabs.some(item => item.id === week?.tab) ? week?.tab : tabs[0].id} onChange={week?.open} />;
}
