import { AtlasEmblem } from "../../src";

export default function Example() {
  return <div className="row">{["frost-mage", "blood-death-knight", "holy-paladin", "guardian-druid"].map((spec) => <AtlasEmblem key={spec} size="md"><img src={`/thumbs/crests/specializations/${spec}.webp`} alt="" /></AtlasEmblem>)}</div>;
}
