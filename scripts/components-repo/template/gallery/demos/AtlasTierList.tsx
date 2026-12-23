import { useState } from "react";
import { AtlasTierList, type AtlasTierOrder } from "../../src";

export const wide = true;

const tiers = [
  { id: "s", label: "S", color: "#e2a53a" },
  { id: "a", label: "A", color: "#a878e0" },
  { id: "b", label: "B", color: "#5b9be0" },
  { id: "c", label: "C", color: "#6fae6a" },
];
const places: AtlasTierOrder = {
  s: ["frost-mage", "shadow-priest", "blood-death-knight", "holy-paladin"],
  a: ["arms-warrior", "outlaw-rogue", "windwalker-monk", "guardian-druid", "elemental-shaman", "augmentation-evoker", "beast-mastery-hunter", "demonology-warlock"],
  b: ["balance-druid", "havoc-demon-hunter", "devastation-evoker", "retribution-paladin", "mistweaver-monk", "fire-mage", "restoration-shaman"],
  c: ["survival-hunter", "subtlety-rogue", "fury-warrior", "discipline-priest", "feral-druid"],
};
const pool = ["affliction-warlock", "unholy-death-knight", "marksmanship-hunter", "brewmaster-monk"];
const items = [...Object.values(places).flat(), ...pool].map((id) => ({
  id,
  name: id.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" "),
  image: `/thumbs/crests/specializations/${id}.webp`,
}));

export default function Example() {
  const [order, setOrder] = useState(places);
  return <AtlasTierList label="My tier list" tiers={tiers} items={items} order={order} onOrderChange={setOrder} />;
}
