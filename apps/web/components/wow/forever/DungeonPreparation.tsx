import entries from "./dungeonEntry.json";
import { AtlasSection } from "@/components/atlas";
import { AtlasSplit } from "@gildra/atlas-ui/AtlasSplit";
import type { Lang } from "@/lib/i18n-paths";
import { dungeonCopy } from "../shared/dungeons/dungeonCopy";
import type { DungeonGuide } from "./dungeonGuides";
import stories from "./dungeonStories.json";
import { allDungeons, partySize } from "./instanceFacts";
import { Supplies } from "./Supplies";
import { supplyCopy } from "./supplyCopy";
import styles from "./dungeonGuide.module.css";

const access: Record<string, [string, string]> = {
  "the-deadmines": ["Save Defias Gunpowder for the cannon at Ironclad Cove.", "Оставьте порох Братства Справедливости для пушки у бухты."],
  "blackrock-depths": ["Shadowforge Key opens the shortcut to the West Garrison.", "Ключ Тенегорна открывает короткий путь в Западный гарнизон."],
  "blackrock-spire": ["For the upper spire, arrange a Seal of Ascension.", "Для верхнего яруса возьмите Печать Вознесения."],
  "scholomance": ["Bring the Skeleton Key to the school gate.", "Для ворот школы возьмите отмычку Некроситета."],
  "stratholme": ["Key to the City opens the service gate.", "Ключ от города открывает служебный вход."],
  "zul-farrak": ["Loot the Executioner’s Key before opening the cages.", "Перед открытием клеток заберите ключ палача."],
};
const defenses = [
  { type: "fire", pattern: /fire damage|fire nova|fireball|flame breath/i },
  { type: "frost", pattern: /frost damage|frostbolt|blizzard|frost nova/i },
  { type: "nature", pattern: /nature damage|chain lightning|lightning bolt/i },
  { type: "shadow", pattern: /shadow damage|shadow bolt|shadow nova/i },
  { type: "arcane", pattern: /arcane damage|arcane explosion|arcane missiles/i },
] as const;

/** What to settle before going in: the way, the keys, the party, the potions. */
export function DungeonPreparation({ slug, guide, lang }: { slug: string; guide: DungeonGuide; lang: Lang }) {
  const c = dungeonCopy[lang];
  const level = allDungeons.find(dungeon => dungeon.slug === slug)!.min;
  const spells = guide.bosses.flatMap(boss => boss.mechanics ?? []).map(skill => `${skill.name} ${skill.response.en}`).join(" ");
  return <AtlasSection id="prepare" title={c.beforeTheRun}>
    <AtlasSplit className={styles.prepare} weights={[3, 2]}>
      <div>
        <h3>{c.accessAndSupplies}</h3>
        <p>{entries[slug as keyof typeof entries].intro[lang]}</p>
        <p>{guide.entrance[lang]}</p>
        {access[slug] && <p>{access[slug][lang === "ru" ? 1 : 0]}</p>}
        {guide.preparation?.map(note => <p key={note.en}>{note[lang]}</p>)}
        <h3>{c.dungeonHistory}</h3>
        <p>{stories[slug as keyof typeof stories][lang]}</p>
      </div>
      <div>
        <h3>{c.partyAndThreats}</h3>
        <p>{partySize(slug) === "5" ? c.partyOfFive : c.largeParty}</p>
        <h3>{supplyCopy[lang].title}</h3>
        <Supplies lang={lang} level={level} defenses={defenses.filter(row => row.pattern.test(spells)).map(row => row.type)} />
      </div>
    </AtlasSplit>
  </AtlasSection>;
}
