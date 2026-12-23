import { AtlasCard, AtlasGrid } from "../../src";
import { BossIcon, LootIcon } from "../../src/icons/game";

export default function Example() {
  return (
    <AtlasGrid min={220} fit>
      <AtlasCard href="#stratholme" eyebrow="Dungeon" title="Stratholme" image={{ src: "/thumbs/scenes/forever/stratholme-classic.webp", alt: "" }} meta={[{ icon: <BossIcon size={16} />, label: "8 bosses" }]} />
      <AtlasCard href="#lair" eyebrow="Raid" title="Onyxia's Lair" image={{ src: "/thumbs/scenes/forever/onyxias-lair-classic.webp", alt: "" }} meta={[{ icon: <LootIcon size={16} />, label: "24 items" }]} />
    </AtlasGrid>
  );
}
