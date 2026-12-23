import { AtlasCard, AtlasGrid } from "../../src";
import { BossIcon, LootIcon, TimerIcon } from "../../src/icons/game";

export default function Example() {
  return (
    <div className="stack">
      <AtlasGrid min={220} fit>
        <AtlasCard href="#stratholme" eyebrow="Dungeon" title="Stratholme" image={{ src: "/thumbs/scenes/forever/stratholme-classic.webp", alt: "" }} meta={[{ icon: <BossIcon size={16} />, label: "8 bosses" }, { icon: <TimerIcon size={16} />, label: "45 min" }]} />
        <AtlasCard href="#lair" eyebrow={<span lang="ru">Рейд</span>} title={<span lang="ru">Логово Ониксии, матери драконов</span>} image={{ src: "/thumbs/scenes/forever/onyxias-lair-classic.webp", alt: "" }} meta={[{ icon: <LootIcon size={16} />, label: "24 items" }]} />
      </AtlasGrid>
      <AtlasCard layout="feature" href="#uldaman" eyebrow="This week" title="Uldaman" description="Titan halls under the badlands, with a hidden map room behind the third boss." image={{ src: "/thumbs/scenes/forever/uldaman-classic.webp", alt: "" }} />
    </div>
  );
}
