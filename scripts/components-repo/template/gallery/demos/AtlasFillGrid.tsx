import { AtlasCard, AtlasFillGrid } from "../../src";
import { TimerIcon } from "../../src/icons/game";

export const wide = true;

const places = [["uldaman", "Uldaman"], ["maraudon", "Maraudon"], ["gnomeregan", "Gnomeregan"], ["sunken-temple", "Sunken Temple"], ["zul-farrak", "Zul'Farrak"]];

export default function Example() {
  return (
    <AtlasFillGrid min={260} label="Dungeons">
      {places.map(([id, title], index) => <AtlasCard key={id} href={`#${id}`} title={title} image={{ src: `/thumbs/scenes/forever/${id}-classic.webp`, alt: "" }} meta={[{ icon: <TimerIcon size={16} />, label: `${28 + index}:00` }]} />)}
    </AtlasFillGrid>
  );
}
