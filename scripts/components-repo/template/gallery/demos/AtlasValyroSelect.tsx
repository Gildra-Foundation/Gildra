import { useState } from "react";
import { AtlasField, AtlasGrid } from "../../src";
import { AtlasValyroSelect } from "../../src/AtlasValyroSelect";
import { DamageIcon, HealerIcon, TankIcon } from "../../src/icons/game";

const specs = [
  { label: "Paladin", options: [{ value: "protection", label: "Protection", icon: <TankIcon size={18} /> }, { value: "holy", label: "Holy", icon: <HealerIcon size={18} /> }, { value: "retribution", label: "Retribution", icon: <DamageIcon size={18} /> }] },
  { label: "Mage", options: [{ value: "frost", label: "Frost", icon: <DamageIcon size={18} /> }, { value: "fire", label: "Fire", icon: <DamageIcon size={18} />, disabled: true }] },
];

export default function Example() {
  const [spec, setSpec] = useState("holy");
  return (
    <AtlasGrid min={220} fit>
      <AtlasField label="Specialization" htmlFor="spec"><AtlasValyroSelect id="spec" aria-label="Specialization" value={spec} onValueChange={(value: string) => setSpec(value)} options={specs} /></AtlasField>
      <AtlasField label="Region" htmlFor="region"><AtlasValyroSelect id="region" aria-label="Region" disabled placeholder="Choose a realm first" options={[]} /></AtlasField>
    </AtlasGrid>
  );
}
