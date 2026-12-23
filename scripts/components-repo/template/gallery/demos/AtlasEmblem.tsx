import { AtlasEmblem } from "../../src";
import { TankIcon } from "../../src/icons/game";

const crest = (spec: string) => <img src={`/thumbs/crests/specializations/${spec}.webp`} alt="" />;

export default function Example() {
  return (
    <div className="row">
      <AtlasEmblem>{crest("guardian-druid")}</AtlasEmblem><b>Guardian Druid</b>
      <AtlasEmblem size="md">{crest("frost-mage")}</AtlasEmblem><span>Frost Mage</span>
      <AtlasEmblem size="md"><TankIcon size={22} /></AtlasEmblem><span>Tank</span>
    </div>
  );
}
