import { AtlasSplit } from "@gildra/atlas-ui/AtlasSplit";
import { professionIconUrl, treasureMacro, wayCommand } from "@/lib/wow/professions/leveling";
import type { KnowledgeSource, ProfessionData } from "@/lib/wow/professions/types";
import { CopyCommand } from "./CopyCommand";
import { ProfessionItemLabel } from "./ProfessionParts";
import { professionsCopy } from "./professionsCopy";
import styles from "./professions.module.css";

type Lang = "en" | "ru";

/** Coordinates as one small button: it reads "47.8, 51.6" and copies the waypoint command. */
function Way({ place, name, lang }: { place: { map: number; x: number; y: number }; name: string; lang: Lang }) {
  const c = professionsCopy[lang];
  return <CopyCommand text={wayCommand(place, name)} copy={c.copy} copied={c.copied} failed={c.copyFailed}>{place.x.toFixed(1)}, {place.y.toFixed(1)}</CopyCommand>;
}

function SourceRow({ source, data, lang }: { source: KnowledgeSource; data: ProfessionData; lang: Lang }) {
  const c = professionsCopy[lang];
  return <tr>
    <th scope="row">
      <span className={styles.sourceItems}>
        {source.items.map((id) => {
          const item = data.items[id];
          return <ProfessionItemLabel key={id} lang={lang} name={item?.name[lang] ?? null} icon={professionIconUrl(item?.icon)} quality={item?.quality ?? null} rank={null} />;
        })}
      </span>
    </th>
    <td data-label="">{c.kindsKnowledge[source.kind]}{source.vendor ? <span className={styles.place}>{source.vendor.name[lang]}, {source.vendor.zone[lang]} <Way place={source.vendor} name={source.vendor.name[lang]} lang={lang} /></span> : null}</td>
    <td data-numeric>{source.items.length > 1 ? `${source.items.length} × ${source.points}` : source.points}</td>
  </tr>;
}

/** The trainer in one line: name, zone and the waypoint. */
export function ProfessionTrainer({ data: { trainer }, lang }: { data: ProfessionData; lang: Lang }) {
  return <p className={styles.trainer}><strong>{trainer.name[lang]}</strong><span>{trainer.zone[lang]}</span><Way place={trainer} name={trainer.name[lang]} lang={lang} /></p>;
}

/** Every knowledge source with its points beside the one-time treasures with their waypoints. */
export function ProfessionKnowledge({ data, lang }: { data: ProfessionData; lang: Lang }) {
  const c = professionsCopy[lang];
  const { weekly, oneTime, treasures } = data.knowledge;
  const ways = treasures.map((t) => wayCommand(t, data.items[t.item]?.name[lang] ?? "")).join("\n");
  const groups = [{ title: c.weekly, rows: weekly }, { title: c.oneTime, rows: oneTime }].filter((group) => group.rows.length);
  if (!groups.length && !treasures.length) return null;
  return <AtlasSplit>
      {groups.length ? <div className={styles.panel}>
        <table className={styles.table} data-lead="last">
          <thead><tr><th scope="col">{c.knowledge}</th><th scope="col">{c.source}</th><th scope="col" data-numeric>{c.points}</th></tr></thead>
          {groups.map((group) => <tbody key={group.title}>
            <tr className={styles.groupRow}><th scope="rowgroup" colSpan={3}>{group.title}</th></tr>
            {group.rows.map((source) => <SourceRow key={source.items.join("-")} source={source} data={data} lang={lang} />)}
          </tbody>)}
        </table>
      </div> : null}
      {treasures.length ? <div className={styles.panel}>
        <table className={styles.table} data-lead="last" aria-label={c.treasuresLabel}>
          <caption>{c.treasures}</caption>
          <thead><tr><th scope="col">{c.treasures}</th><th scope="col">{c.zone}</th><th scope="col" data-numeric>{c.points}</th></tr></thead>
          <tbody>
            {treasures.map((t) => {
              const item = data.items[t.item];
              return <tr key={t.quest}>
                <th scope="row"><ProfessionItemLabel lang={lang} name={item?.name[lang] ?? null} icon={professionIconUrl(item?.icon)} quality={item?.quality ?? null} rank={null} /></th>
                <td data-label=""><span className={styles.place}>{t.zone[lang]} <Way place={t} name={item?.name[lang] ?? ""} lang={lang} /></span></td>
                <td data-numeric>{t.points}</td>
              </tr>;
            })}
          </tbody>
        </table>
        <div className={styles.tableFoot}>
          <CopyCommand text={ways} copy={c.copy} copied={c.copied} failed={c.copyFailed}>{c.copyAll}</CopyCommand>
          <CopyCommand text={treasureMacro(treasures.map((t) => t.quest), { done: c.done, missing: c.missing })} copy={c.copy} copied={c.copied} failed={c.copyFailed}>{c.macro}</CopyCommand>
        </div>
      </div> : null}
    </AtlasSplit>;
}
