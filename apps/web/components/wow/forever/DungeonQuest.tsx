import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { GuideValue } from "./shared/GuideValue";
import type { Lang } from "@/lib/i18n-paths";
import facts from "./questFacts.json";
import { questCopy } from "./questCopy";
import styles from "./expedition.module.css";

type Title = Record<Lang, string>;
type Location = Title & { coords: number[] | null };
type Info = {
  min: number; guideMin?: number; baseXp: number; faction: string | null; copper: number | null;
  classIds?: number[];
  benefit?: Title & { spellId: number };
  objective: Title;
  before?: Title & { ids: number[]; kind: string };
  givers: Location[];
  returnToGiver?: boolean;
  turnIn?: Location;
  locationSource?: string;
  items: (Title & {qty: number; choice: boolean; id: number})[];
};
const index: Record<string, Info> = facts;

export function DungeonQuest({ quest, lang }: { quest: Title & {url: string}; lang: Lang }) {
  const c = questCopy[lang];
  const info = index[quest.url.split("/").pop() ?? ""];
  if (!info) return <a href={quest.url} target="_blank" rel="noreferrer">{quest[lang]} ↗</a>;
  const places = info.givers.map(place => ({ place, label: info.returnToGiver ? c.both : c.start }));
  if (info.turnIn) places.push({ place: info.turnIn, label: c.end });
  const classes = foreverClasses.filter(row => info.classIds?.includes(row.id)).map(row => row.name[lang]);
  const stepLabels: Record<string, string> = {
    lead: c.lead, both: c.bothRequired, variant: c.variant, linked: c.linked, previous: c.previous,
  };
  const amount = info.copper ?? 0;
  const coins = [Math.floor(amount / 10000), Math.floor(amount / 100) % 100, amount % 100]
    .map((value, i) => value ? value + " " + [c.gold, c.silver, c.copper][i] : "").filter(Boolean);
  return <details className={styles.quest}>
    <summary>{quest[lang]}</summary>
    <small>{[
      (info.guideMin ? c.clientLevel : c.level) + " " + info.min,
      info.guideMin && c.guideLevel + " " + info.guideMin,
      classes.join(" / "),
      info.faction === "alliance" ? c.alliance : info.faction === "horde" ? c.horde : "",
    ].filter(Boolean).join(" · ")}</small>
    {info.before && <p>
      <strong>{stepLabels[info.before.kind] ?? c.previous}</strong> · {info.before[lang]}{" "}
      <small>({info.before.ids.map(id => "#" + id).join(info.before.kind === "variant" ? " / " : " + ")})</small>
    </p>}
    <p><strong>{c.objective}</strong> · {info.objective[lang]}</p>
    {places.map(({ place, label }, i) => <p key={i}><strong>{label}</strong> · {place[lang]}
      {place.coords && <> <GuideValue>({place.coords.map(n => n.toLocaleString(lang)).join(" / ")})</GuideValue></>}</p>)}
    {[false, true].map(choice => {
      const items = info.items.filter(i => i.choice === choice);
      if (!items.length) return null;
      return <div key={String(choice)}><strong>{choice ? c.choose : c.receive}</strong>
        <ul>{items.map(i => <li key={i.id} title={i.en}>{i[lang]}{i.qty > 1 && " × " + i.qty}</li>)}</ul>
      </div>;
    })}
    {info.benefit && <p><strong>{c.receive}</strong> · {info.benefit[lang]}</p>}
    {!!coins.length && <p>{coins.join(" ")}</p>}
    <p>{info.baseXp === 0 ? c.noXp : <>{c.baseXp} · {info.baseXp.toLocaleString(lang)}</>}</p>
    {info.locationSource && <a target="_blank" rel="noreferrer" href={info.locationSource}>{c.locationSource} ↗</a>}
    <a target="_blank" rel="noreferrer" href={quest.url}>{c.source} ↗</a>
  </details>;
}
