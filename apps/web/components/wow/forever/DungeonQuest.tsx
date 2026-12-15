import { GuideValue } from "./shared/GuideValue";
import type { Lang } from "@/lib/i18n-paths";
import facts from "./questFacts.json";
import { questCopy } from "./questCopy";
import styles from "./expedition.module.css";

type Title = Record<Lang, string>;
type Info = {
  min: number; baseXp?: number; faction: string | null; copper: number | null;
  givers: (Title & {coords: number[] | null})[];
  items: (Title & {qty: number; choice: boolean; id: number})[];
};
const index: Record<string, Info> = facts;

export function DungeonQuest({ quest, lang }: { quest: Title & {url: string}; lang: Lang }) {
  const c = questCopy[lang];
  const info = index[quest.url.split("/").pop() ?? ""];
  if (!info) return <a href={quest.url} target="_blank" rel="noreferrer">{quest[lang]} ↗</a>;
  const amount = info.copper ?? 0;
  const coins = [Math.floor(amount / 10000), Math.floor(amount / 100) % 100, amount % 100]
    .map((value, i) => value ? value + " " + [c.gold, c.silver, c.copper][i] : "").filter(Boolean);
  return <details className={styles.quest}>
    <summary>{quest[lang]}</summary>
    <small>{[c.level + " " + info.min, info.faction === "alliance" ? c.alliance : info.faction === "horde" ? c.horde : ""].filter(Boolean).join(" · ")}</small>
    {info.givers.map((giver, i) => <p key={i}><strong>{c.start}</strong> · {giver[lang]}
      {giver.coords && <> <GuideValue>({giver.coords.map(n => n.toLocaleString(lang)).join(" / ")})</GuideValue></>}</p>)}
    {[false, true].map(choice => {
      const items = info.items.filter(i => i.choice === choice);
      if (!items.length) return null;
      return <div key={String(choice)}><strong>{choice ? c.choose : c.receive}</strong>
        <ul>{items.map(i => <li key={i.id} title={i.en}>{i[lang]}{i.qty > 1 && " × " + i.qty}</li>)}</ul>
      </div>;
    })}
    {!!coins.length && <p>{coins.join(" ")}</p>}
    {info.baseXp && <p>{lang === "ru" ? "Базовый опыт" : "Base XP"} · {info.baseXp.toLocaleString(lang)}</p>}
    {!info.baseXp && !info.items.length && !amount && <p>{c.unknown}</p>}
    <a target="_blank" rel="noreferrer" href={quest.url}>{c.source} ↗</a>
  </details>;
}
