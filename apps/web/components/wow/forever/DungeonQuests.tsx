import { FOREVER_UI_TEXTURES } from "@/lib/games/wow/assets";
import { recordIcon } from "@/lib/forever/database/recordIcon";
import { AbilityIcon } from "./DungeonIcon";
import { newDungeons, returningDungeonDetails } from "./instanceData";
import { instanceName } from "./instanceLocalization";
import { foreverRecord } from "@/lib/forever/database/server";
import Link from "next/link";
import { AtlasTable } from "@gildra/atlas-ui/AtlasTable";
import { foreverClasses } from "@/lib/data/wow/foreverRoster";
import { foreverRecordPath } from "@/lib/forever/database/contract";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonGuideCopy } from "./dungeonGuideCopy";
import entries from "./dungeonEntry.json";
import { questCopy } from "./questCopy";
import facts from "./questFacts.json";
import styles from "./quests.module.css";

type Text = Record<Lang, string>;
type Place = Text & { coords: number[] | null };
type Quest = {
  id: number; min: number; guideMin?: number; baseXp: number; faction: string | null; copper: number | null;
  classIds?: number[]; benefit?: Text & { spellId: number }; objective: Text;
  before?: Text & { ids: number[]; kind: string };
  givers: Place[]; returnToGiver?: boolean; turnIn?: Place;
  items: (Text & { qty: number; choice: boolean; id: number })[];
};
const quests: Record<string, Quest> = facts;

/** The quests of a dungeon: what to do, who gives them and what they pay. */
export async function DungeonQuests({ slug, lang, questId }: { slug: string; lang: Lang; questId?: number }) {
  const c = questCopy[lang];
  const dungeon = questId ? [...newDungeons, ...returningDungeonDetails].find(row => row.slug === slug) : null;
  const all = entries[slug as keyof typeof entries].quests.map(quest => ({ name: quest[lang], info: quests[quest.url.split("/").pop()!] }));
  const others = questId ? all.filter(row => row.info.id !== questId) : [];
  const rows = all.filter(row => !questId || row.info.id === questId);
  const rewards = new Map(await Promise.all(rows.flatMap(row => row.info.items.map(async item =>
    [item.id, await foreverRecord("item", item.id)] as const))));
  const place = (spot: Place) => <>{spot[lang]}{spot.coords ? ` (${spot.coords.map(value => value.toLocaleString(lang)).join(", ")})` : ""}</>;
  const steps: Record<string, string> = { lead: c.lead, both: c.bothRequired, variant: c.variant, linked: c.linked };
  const coins = (copper: number) => [Math.floor(copper / 10000), Math.floor(copper / 100) % 100, copper % 100]
    .map((value, index) => value ? `${value} ${[c.gold, c.silver, c.copper][index]}` : "").filter(Boolean).join(" ");
  return <>
  <AtlasTable className={styles.table} label={dungeonGuideCopy[lang].quests} layout="cards" rows={rows} rowKey={row => String(row.info.id)} columns={[
    { key: "quest", header: dungeonGuideCopy[lang].quest, rowHeader: true, cell: ({ name, info }) => <div className={styles.quest}>
      <div className={styles.name}><AbilityIcon src={FOREVER_UI_TEXTURES.types.quest} />{questId ? <Link href={`${lang === "ru" ? "/ru" : ""}/wow/forever/dungeons/${slug}#quests`}>{dungeon ? instanceName(dungeon.name, lang) : dungeonGuideCopy[lang].quests} ↗</Link>
        : <Link href={foreverRecordPath("quest", info.id, lang)} prefetch={false}>{name}</Link>}</div>
      <span>{info.objective[lang]}</span>
      {info.before ? <span>{steps[info.before.kind] ?? c.previous}: {info.before[lang]}</span> : null}
    </div> },
    { key: "level", header: c.level, numeric: true, cell: ({ info }) => info.guideMin ?? info.min },
    { key: "who", header: c.side, cell: ({ info }) => [
      info.faction === "alliance" ? c.alliance : info.faction === "horde" ? c.horde : c.anySide,
      foreverClasses.filter(row => info.classIds?.includes(row.id)).map(row => row.name[lang]).join(", "),
    ].filter(Boolean).join(" · ") },
    { key: "giver", header: c.start, cell: ({ info }) => <div className={styles.lines}>
      {info.givers.map((spot, index) => <span key={index}>{place(spot)}</span>)}
      {info.turnIn && !info.returnToGiver ? <span>{c.end}: {place(info.turnIn)}</span> : null}
    </div> },
    { key: "reward", header: c.receive, cell: ({ info }) => <div className={styles.lines}>
      {info.items.length ? <span className={styles.lines}>{info.items.filter(item => item.choice).length > 1 ? `${c.choose}: ` : ""}{info.items.map(item => <span className={styles.reward} key={item.id}>
        <AbilityIcon src={recordIcon(rewards.get(item.id) ?? { type: "item", id: item.id })} />
        {rewards.get(item.id) ? <Link href={foreverRecordPath("item", item.id, lang)} prefetch={false}>{item[lang]}</Link> : item[lang]}{item.qty > 1 ? ` × ${item.qty}` : ""}</span>)}</span> : null}
      {info.benefit ? <span>{info.benefit[lang]}</span> : null}
      <span>{[info.baseXp ? `${info.baseXp.toLocaleString(lang)} ${c.xp}` : c.noXp, info.copper ? coins(info.copper) : ""].filter(Boolean).join(" · ")}</span>
    </div> },
  ]} />
  {others.length > 0 && <section className={styles.more}>
    <h2>{lang === "ru" ? "Другие задания подземелья" : "Other dungeon quests"}</h2>
    <ul>{others.map(({ name, info }) => <li key={info.id}>
      <Link href={foreverRecordPath("quest", info.id, lang)} prefetch={false}>
        <AbilityIcon src={FOREVER_UI_TEXTURES.types.quest} />{name}<span>{c.level} {info.guideMin ?? info.min}</span>
      </Link>
    </li>)}</ul>
  </section>}
  </>;
}
