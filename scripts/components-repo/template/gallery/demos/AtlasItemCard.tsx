import { AtlasItemCard } from "../../src";
import { TankIcon } from "../../src/icons/game";

export default function Example() {
  return <AtlasItemCard
    name="Bulwark of the North Gate" color="#a878e0" level="Item level 272" icon={<TankIcon size={26} />} kind={["Off hand", "Shield"]}
    stats={[{ label: "Armor", value: "1,842" }, { label: "Stamina", value: "+318" }, { label: "Haste", value: "+94" }]}
    effects={["Equip: blocking a spell heals the nearest ally."]} footer="Drops from the Warden"
  />;
}
