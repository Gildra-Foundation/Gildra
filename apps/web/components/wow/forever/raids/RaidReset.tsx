"use client";
import { useEffect, useMemo, useState } from "react";
import { useArcana } from "@/lib/arcana/store";
import { useJournal } from "@/lib/arcana/useJournal";
import { CalendarClock } from "lucide-react";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";
import type { Lang } from "@/lib/i18n-paths";
import { regions, nextReset, type Region } from "./resets";
import { resetCopy } from "./resetCopy";
import s from "./reset.module.css";

const key = "forever.raid.region";
const choices = Object.keys(regions) as Region[];

export function RaidReset({ lang }: { lang: Lang }) {
  const c = resetCopy[lang];
  const [guestRegion, choose] = useState<Region>("EU");
  const {account:{forever:hero}} = useArcana();
  const journal = useJournal("forever",!!hero);
  const region = hero ? journal.data[hero.id]?.region??"EU" : guestRegion;
  const [now, tick] = useState<number>();
  useEffect(() => {
    const refresh = () => tick(Date.now());
    const frame = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(key);
        choose(choices.find(id => id === saved) ?? "EU");
      } catch { /* Storage is optional. */ }
      refresh();
    });
    const timer = window.setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const hour = now && Math.floor(now / 3600000);
  const reset = useMemo(() => hour && nextReset(hour * 3600000, region), [hour, region]);
  const local = useMemo(() => reset && new Intl.DateTimeFormat(c.locale, {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZoneName: "short",
  }).format(reset), [reset, c.locale]);
  const left = now && reset ? Math.ceil((reset - now) / 1000) : 0;
  const time = [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60]
    .map(n => String(n).padStart(2, "0")).join(":");
  return <div className={s.reset}>
    <CalendarClock aria-hidden />
    <div>
      {c.title} <strong role="timer">{reset ? Math.floor(left / 86400) + " " + c.day + " " + time : "—"}</strong>
      <small>{c.local} · {reset ? <time dateTime={new Date(reset).toISOString()}>
        {local}
      </time> : "—"}</small>
    </div>
    <AtlasSelect disabled={!!hero && journal.status!=="ready"} aria-label={c.region} value={region} onChange={event => {
      const id = event.target.value as Region;
      if (hero) { void journal.save(hero.id,b=>({...b,region:id})); return; }
      choose(id);
      try { localStorage.setItem(key, id); } catch { /* Keep this selection for the current page. */ }
      window.dispatchEvent(new Event("forever-raid-change"));
    }}>{choices.map(id => <option key={id}>{id}</option>)}</AtlasSelect>
  </div>;
}
