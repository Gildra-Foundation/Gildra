"use client";
import { useEffect, useState } from "react";
import { useArcana } from "@/lib/arcana/store";
import { useJournal, useWeekClock } from "@/lib/arcana/useJournal";
import { regionOf, toggleKill, weekOf } from "@/lib/arcana/progress";
import { Star, Check } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { RaidId } from "./raidInfo";
import type { Lang } from "@/lib/i18n-paths";
import { useDungeonStars } from "../../shared/dungeons/useDungeonSave";
import { raidEncounters } from "../instanceData";
import { tactics } from "./tactics";
import { nextReset, regions, type Region } from "./resets";
import { changeWeek, readWeeks, type Week } from "./raidProgress";
import { progressCopy } from "./progressCopy";
import s from "./raid.module.css";

const memory = new Map<string,string>();
function read(key: string) {
  try { return memory.get(key) ?? localStorage.getItem(key); }
  catch { return memory.get(key) ?? null; }
}

export function RaidProgress({ slug, lang, boss }: { slug: RaidId; lang: Lang; boss: string }) {
  const [stars, toggle] = useDungeonStars("forever:raids");
  const [local, set] = useState<{region: Region; reset: number; weeks: Week[]; key: string}>();
  const [temporary, warn] = useState(false);
  const roster = raidEncounters[slug];
  const c = progressCopy[lang];
  useEffect(() => {
    let timer: number;
    function refresh() {
      const current = read("forever.raid.region");
      const region = (Object.keys(regions) as Region[]).find(r => r === current) ?? "EU";
      const key = "forever:weekly:v1:" + region + ":" + slug;
      const reset = nextReset(Date.now(), region);
      set({region, key, reset, weeks: readWeeks(read(key), roster)});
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
  const {account:{forever:hero},status} = useArcana();
  const journal = useJournal("forever",!!hero);
  const now = useWeekClock();
  const saved = hero ? journal.data[hero.id]??{} : undefined;
  const book = hero && saved ? {
    region:regionOf(hero,saved), reset:weekOf(hero,saved,now).reset,
    weeks:(saved.weeks??[]).map(w=>({reset:w.reset,kills:roster.filter(b=>w.kills.includes(slug+"/"+b))})).filter(w=>w.kills.length),
  } : local;
  const busy = hero ? journal.status!=="ready" : status==="loading" || status==="idle";
  const kills = book?.weeks.find(w => w.reset === book.reset)?.kills ?? [];
  const previous = book?.weeks.filter(w => w.reset < book.reset) ?? [];
  const done = kills.includes(boss);
  const favorite = stars.includes(slug);
  function mark() {
    if (!book || !roster.includes(boss)) return;
    if (hero) {
      void journal.save(hero.id,b=>toggleKill(b,weekOf(hero,b,Date.now()),slug+"/"+boss));
      return;
    }
    if (!local) return;
    const updated = changeWeek(readWeeks(read(local.key), roster), book.region, Date.now(), boss);
    const raw = JSON.stringify(updated);
    try { localStorage.setItem(local.key, raw); memory.delete(local.key); warn(false); }
    catch { memory.set(local.key, raw); warn(true); }
    window.dispatchEvent(new Event("forever-raid-change"));
  }
  return <div className={s.week}>
    <strong>{hero && hero.name+" · "}{c.title} · {book?.region} · {kills.length}/{roster.length}</strong>
    <progress max={roster.length} value={kills.length} aria-label={c.title} />
    <div>
      <AtlasButton size="sm" disabled={!book||busy} icon={<Check />} aria-pressed={done} onClick={mark}>{done ? c.done : c.add}</AtlasButton>
      <AtlasButton size="sm" icon={<Star fill={favorite ? "currentColor" : "none"} />} aria-pressed={favorite} onClick={() => toggle(slug)}>{favorite ? c.saved : c.favorite}</AtlasButton>
    </div>
    {hero && ["error","conflict","full"].includes(journal.status) && <AtlasButton onClick={journal.reload}>{lang==="ru"?"Ошибка сохранения · Обновить":"Sync failed · Reload"}</AtlasButton>}
    {!hero && temporary && <small role="status">{c.memory}</small>}
    <details>
      <summary>{c.history}</summary>
      <small>{hero?hero.name:c.local}</small>
      {!previous.length && <p>{c.empty}</p>}
      {previous.map(week => <p key={week.reset}>{new Date(week.reset).toLocaleDateString(lang)} · {week.kills.length}/{roster.length}
        <br />{week.kills.map(n => lang === "ru" ? tactics[n].ru : n).join(", ")}</p>)}
    </details>
  </div>;
}
