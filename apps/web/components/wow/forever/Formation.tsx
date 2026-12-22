"use client";
import { StackIcon } from "@gildra/atlas-ui/icons/game";
import { useState } from "react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import type { Lang } from "@/lib/i18n-paths";
import { formationCopy, patterns, type Layout, type Stage } from "./formationCopy";
import { usePartyRole } from "../shared/dungeons/useDungeonSave";
import s from "./formation.module.css";

type Actor = "boss" | "tank" | "healer" | "dps" | "marked";
type Spot = [Actor, number, number];
type Diagram = { spots: Spot[]; path?: string; hazard?: string; wall?: boolean };
const standard: Spot[] = [["boss",160,80],["tank",160,43],["healer",160,155],["dps",116,113],["dps",204,113]];
const spread: Spot[] = [["boss",160,80],["tank",160,43],["healer",160,163],["dps",72,113],["dps",248,113]];
const charts: Record<Layout,Diagram> = {
  anchor: { spots: standard },
  pair: { spots: [...standard.slice(1),["boss",137,80],["boss",183,80]] },
  clear: { spots: standard, path: "M45 150Q-22 12 100 20M220 20Q342 12 275 150" },
  cast: { spots: [["boss",160,80],["tank",160,43],["dps",128,92],["dps",240,123],["healer",163,157]] },
  dive: { spots: standard, path: "M227 131L270 38M259 43L270 38L273 49" },
  flank: { spots: [["boss",160,80],["tank",160,43],["dps",120,86],["dps",90,115],["healer",60,143]], hazard: "M160 80L116 10H204ZM160 80L112 185H208Z" },
  lane: { spots: standard, hazard: "M0 0H63V200H0ZM257 0H320V200H257Z" },
  avoid: { spots: standard.map(([actor,x,y]) => [actor,x-63,y]), path:"M167 98H263", hazard:"M160 97a63 63 0 1 1-126 0a63 63 0 1 1 126 0" },
  nova: { spots: [["boss",160,80],["tank",160,43],["dps",121,104],["dps",199,104],["healer",160,175]], path: "M106 115L59 150M214 115L261 150", hazard: "M223 80a63 63 0 1 1-126 0a63 63 0 1 1 126 0" },
  reinforce: { spots: [...spread,["boss",264,45]], path:"M245 45H181" },
  centre: { spots: standard, hazard: "M0 0H320V200H0ZM160 10a112 90 0 1 0 0 180a112 90 0 1 0 0 -180" },
  corridor: { spots: [["boss",160,27],["tank",160,101],["dps",121,137],["dps",199,137],["healer",160,173]], path: "M160 45V82", hazard: "M0 0H86V200H0ZM234 0H320V200H234Z" },
  pack: { spots: [...standard,["boss",116,61],["boss",204,61]] },
  distance: { spots: [["boss",160,70],["tank",160,36],["dps",122,92],["dps",247,150],["healer",66,150]] },
  spread: { spots: spread },
  front: { spots: standard, hazard: "M160 80L100 10H220Z" },
  wall: { spots: standard, wall: true },
  kite: { spots: [...standard,["marked",57,55]], path: "M43 69C-8 209 320 231 277 72Q248 -7 93 26" },
  out: { spots: [...standard,["marked",260,60]], path: "M206 83L240 68" },
  adds: { spots: [...standard,["tank",258,106],["boss",271,62]] },
  shift: { spots: standard.map(([actor,x,y]) => [actor,x-63,y]), path:"M167 98H263" },
  run: { spots: [["boss",160,92],["tank",160,21],["healer",160,178],["dps",52,120],["dps",268,120]], hazard:"M220 92a60 60 0 1 1-120 0a60 60 0 1 1 120 0", path:"M193 101L243 114" },
  split: { spots: [82,238].flatMap((x):Spot[] => [["boss",x,69],["tank",x,35],["healer",x,155],["dps",x,112]]) },
  four: { spots: [58,125,195,262].flatMap((x):Spot[] => [["boss",x,68],["tank",x,36],["healer",x,152],["dps",x,109]]) },
  flanks: { spots: [["tank",160,38],["boss",160,78],["dps",93,92],["dps",227,92],["healer",68,134],["healer",252,134]], wall:true, hazard:"M160 78L115 12H205ZM160 78L138 185H182Z" },
  eggs: { spots: [["boss",160,35],["tank",44,97],["tank",276,97],["healer",94,146],["healer",226,146],["dps",118,83],["dps",202,83]] },
  stack: { spots: [["boss",160,70],["tank",160,36],["healer",160,143],["dps",142,113],["dps",178,113]] },
  island: { spots: standard, hazard:"M0 0H320V200H0ZM160 14a106 86 0 1 0 0 172a106 86 0 1 0 0 -172" },
};
const marks = {boss: "☠", tank: "T", healer: "+", dps: "D", marked: "!"};

/** Where everyone stands. Folded in a list of enemies, `open` in a tab of its own. */
export function Formation({ lang, layout, note, open }: { lang: Lang; layout: [Layout, ...Stage[]]; note?: string; open?: boolean }) {
  const [index, select] = useState(0);
  const [role] = usePartyRole();
  const c = formationCopy[lang];
  const [first, ...phases] = layout;
  const options: Stage[] = [[first, formationCopy.en.setup, formationCopy.ru.setup], ...phases.filter(p => p[0] !== first)];
  const current = (options[index] ?? options[0])[0];
  const chart = charts[current];
  const actors = [...new Set(chart.spots.map(([actor]) => actor))];
  const langIndex = lang === "ru" ? 1 : 0;
  const plan = <>
    {options.length > 1 && <div role="group" aria-label={c.phase} className={s.options}>
      {options.map((phase,i) => <AtlasButton size="sm" key={phase[1]} aria-pressed={i === index}
        onClick={() => select(i)}>{phase[lang === "ru" ? 2 : 1]}</AtlasButton>)}
    </div>}
    <svg viewBox="0 0 320 200" role="img" aria-label={patterns[current][langIndex]}>
      <ellipse cx="160" cy="100" rx="146" ry="94" className={s.ring} />
      <ellipse cx="160" cy="100" rx="88" ry="64" className={s.ring} />
      {chart.hazard && <path d={chart.hazard} className={s.hazard} fillRule="evenodd" />}
      {chart.wall && <path d="M92 15H228" className={s.wall} />}
      {chart.path && <path d={chart.path} className={s.path} />}
      {chart.spots.map(([actor,x,y],i) => <g key={i} className={s[actor]} transform={`translate(${x} ${y})`}>
        <title>{c[actor]}</title>
        {role === actor && <circle r="16" className={s.focus} />}
        <circle r="12" /><text textAnchor="middle" y="5">{marks[actor]}</text>
      </g>)}
    </svg>
    <div className={s.legend}>{actors.map(actor => <span className={s[actor]} key={actor}>{marks[actor]} {c[actor]}</span>)}
      {chart.hazard && <span className={s.boss}>{c.danger}</span>}
      {chart.path && <span>┄ {c.move}</span>}{chart.wall && <span>━ {c.wall}</span>}
    </div>
    <p aria-live="polite">{!index && note ? note : patterns[current][langIndex]}</p>
  </>;
  if (open) return <div className={s.root}>{plan}</div>;
  return <details className={s.root}>
    <summary><StackIcon size={16} />{c.title}</summary>
    {plan}
  </details>;
}
