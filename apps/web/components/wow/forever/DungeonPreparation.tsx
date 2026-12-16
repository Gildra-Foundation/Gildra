import { DungeonQuest } from "./DungeonQuest";
import { dungeonText } from "../shared/dungeons/dungeonCopy";
import stories from "./dungeonStories.json";
import { PartyRole } from "./PartyRole";
import { Supplies } from "./Supplies";
import { allDungeons, partySize } from "./instanceFacts";
import { Backpack, BookOpen, Shield } from "lucide-react";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverPanel } from "./shared";
import type { DungeonGuide } from "./dungeonGuides";
import { instanceName } from "./instanceLocalization";
import { bossName } from "./encounterNames";
import entries from "./dungeonEntry.json";
import styles from "./expedition.module.css";

const access: Record<string, [string, string]> = {
  "the-deadmines": ["Save Defias Gunpowder for the cannon at Ironclad Cove.", "Оставьте порох Братства Справедливости для пушки у бухты."],
  "blackrock-depths": ["Shadowforge Key opens the shortcut to the West Garrison.", "Ключ Тенегорна открывает короткий путь в Западный гарнизон."],
  "blackrock-spire": ["For the upper spire, arrange a Seal of Ascension.", "Для верхнего яруса возьмите Печать Вознесения."],
  "scholomance": ["Bring the Skeleton Key to the school gate.", "Для ворот школы возьмите отмычку Некроситета."],
  "stratholme": ["Key to the City opens the service gate.", "Ключ от города открывает служебный вход."],
  "zul-farrak": ["Loot the Executioner’s Key before opening the cages.", "Перед открытием клеток заберите ключ палача."],
};
export function DungeonPreparation({ slug, guide, lang }: { slug: string; guide: DungeonGuide; lang: Lang }) {
  const ru = lang === "ru";
  const entry = entries[slug as keyof typeof entries];
  const advice = guide.bosses.flatMap(b => (b.mechanics ?? []).map(m => ({ ...m, boss: bossName(b, lang) })));
  const dangers = advice.filter(m => /interrupt|cleanse|dispel|purge|remove the curse/i.test(m.response.en));
  const threat = (dangers.length ? dangers : advice).slice(0, 2);
  const level = allDungeons.find(d => d.slug === slug)!.min;
  const spells = advice.map(m => m.name + " " + m.response.en).join(" ");
  const defenses = [
    { type: "fire", pattern: /fire damage|fire nova|fireball|flame breath/i },
    { type: "frost", pattern: /frost damage|frostbolt|blizzard|frost nova/i },
    { type: "nature", pattern: /nature damage|chain lightning|lightning bolt/i },
    { type: "shadow", pattern: /shadow damage|shadow bolt|shadow nova/i },
    { type: "arcane", pattern: /arcane damage|arcane explosion|arcane missiles/i },
  ] as const;
  return <ForeverPanel as="section" id="prepare" className={styles.prepare} title={dungeonText(ru).beforeTheRun} headingLevel={2}>
    <PartyRole lang={lang} />
    <details className={styles.story}>
      <summary>{dungeonText(ru).dungeonHistory}</summary>
      <p>{stories[slug as keyof typeof stories][lang]}</p>
    </details>
    <div className={styles.columns}>
      <div><h3><Backpack />{dungeonText(ru).accessAndSupplies}</h3>
        <p>{guide.entrance[lang]}</p>
        {access[slug] && <p>{access[slug][ru ? 1 : 0]}</p>}
        {guide.preparation?.map(note => <p key={note.en}>{note[lang]}</p>)}
        <Supplies lang={lang} level={level} defenses={defenses.filter(d => d.pattern.test(spells)).map(d => d.type)} />
      </div>
      <div><h3><Shield />{dungeonText(ru).partyAndThreats}</h3>
        <p>{partySize(slug) === "5" ? (dungeonText(ru).partyOfFive)
          : (dungeonText(ru).largeParty)}{entry.time && ` · ≈ ${entry.time} ${dungeonText(ru).minutesSuffix}`}</p>
        {threat.map(m => <p key={m.boss + m.name}><strong>{m.boss} · {m.nameRu && ru ? m.nameRu : instanceName(m.name, lang)}</strong><br />{m.response[lang]}</p>)}
      </div>
      <div><h3><BookOpen />{dungeonText(ru).quests}</h3>
        {entry.quests.map(q => <DungeonQuest key={q.url} quest={q} lang={lang} />)}
      </div>
    </div>
  </ForeverPanel>;
}
