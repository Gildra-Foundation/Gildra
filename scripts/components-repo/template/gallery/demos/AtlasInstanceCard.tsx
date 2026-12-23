import { AtlasInstanceCard, AtlasInstanceLinks, atlasRailFrame } from "../../src";
import { BossIcon } from "../../src/icons/game";

export const wide = true;

const frame = atlasRailFrame({ src: "/art/frames/forever-maps/scarlet-monastery.webp", width: 764, height: 522, bands: [101, 93, 114, 90] }, 14);
const bosses = ["Gatekeeper", "Warden", "Twin bells", "Tower keeper"];
const scenes = ["the-stockade", "stratholme", "scholomance", "uldaman"];

export default function Example() {
  return (
    <AtlasInstanceCard layout="row" href="#card" title="Scarlet Monastery" image="/thumbs/scenes/forever/scarlet-monastery-classic.webp" accent="#d06a4a" frame={frame} meta={<span><BossIcon size={15} />4 bosses</span>}>
      <AtlasInstanceLinks ordered columns={2} label="Bosses" items={bosses.map((label, index) => ({ href: `#${index + 1}`, label, art: `/thumbs/scenes/forever/${scenes[index]}-classic.webp` }))} />
    </AtlasInstanceCard>
  );
}
