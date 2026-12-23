import { useState } from "react";
import { AtlasSegmented } from "../../src";
import { DamageIcon, HealerIcon, TankIcon } from "../../src/icons/game";

export default function Example() {
  const [role, setRole] = useState("all");
  const [mode, setMode] = useState("solo");
  return (
    <div className="row">
      <AtlasSegmented aria-label="Role" value={role} onValueChange={setRole} options={[{ value: "all", label: "All" }, { value: "tank", label: "Tank", icon: <TankIcon size={16} /> }, { value: "healer", label: "Healer", icon: <HealerIcon size={16} /> }, { value: "damage", label: "Damage", icon: <DamageIcon size={16} />, disabled: true }]} />
      <AtlasSegmented aria-label="Mode" size="sm" value={mode} onValueChange={setMode} options={[{ value: "solo", label: "Solo" }, { value: "group", label: "Group" }]} />
    </div>
  );
}
