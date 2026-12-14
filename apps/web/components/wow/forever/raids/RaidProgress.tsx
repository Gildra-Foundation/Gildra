"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Star, Check } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { p, type Lang } from "@/lib/i18n-paths";
import { useDungeonStars } from "../../shared/dungeons/useDungeonSave";
import { raidEncounters } from "../instanceData";
import { raidPath, type RaidId } from "./raidInfo";
import { stops } from "./interiors";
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

export function RaidProgress({ slug, lang, boss }: { slug: RaidId; lang: Lang; boss?: string }) {
  const [stars, toggle] = useDungeonStars("forever:raids");
  const [book, set] = useState<{region: Region; reset: number; weeks: Week[]; key: string}>();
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
  const kills = book?.weeks.find(w => w.reset === book.reset)?.kills ?? [];
  const previous = book?.weeks.filter(w => w.reset < book.reset) ?? [];
  const done = !!boss && kills.includes(boss);
  const favorite = stars.includes(slug);
  const next = stops[slug].find(([i]) => !kills.includes(roster[i]));
  function mark() {
    if (!book || !boss || !roster.includes(boss)) return;
    const updated = changeWeek(readWeeks(read(book.key), roster), book.region, Date.now(), boss);
    const raw = JSON.stringify(updated);
    try { localStorage.setItem(book.key, raw); memory.delete(book.key); warn(false); }
    catch { memory.set(book.key, raw); warn(true); }
    window.dispatchEvent(new Event("forever-raid-change"));
  }
  return <div className={s.week}>
    <strong>{c.title} · {book?.region} · {kills.length}/{roster.length}</strong>
    <progress max={roster.length} value={kills.length} aria-label={c.title} />
    <div>
      {boss && <AtlasButton size="sm" disabled={!book} icon={<Check />} aria-pressed={done} onClick={mark}>{done ? c.done : c.add}</AtlasButton>}
      <AtlasButton size="sm" icon={<Star fill={favorite ? "currentColor" : "none"} />} aria-pressed={favorite} onClick={() => toggle(slug)}>{favorite ? c.saved : c.favorite}</AtlasButton>
    </div>
    {temporary && <small role="status">{c.memory}</small>}
    {next && !boss && <Link prefetch={false} href={p(lang, raidPath(slug)) + "?boss=" + (next[0] + 1) + "#bosses"}>
      {c.next} · {lang === "ru" ? tactics[roster[next[0]]].ru : roster[next[0]]} →
    </Link>}
    <details>
      <summary>{c.history}</summary>
      <small>{c.local}</small>
      {!previous.length && <p>{c.empty}</p>}
      {previous.map(week => <p key={week.reset}>{new Date(week.reset).toLocaleDateString(lang)} · {week.kills.length}/{roster.length}
        <br />{week.kills.map(n => lang === "ru" ? tactics[n].ru : n).join(", ")}</p>)}
    </details>
  </div>;
}
