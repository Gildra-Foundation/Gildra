import { AtlasPhaseTrack } from "../../src";
import { DamageIcon, DodgeIcon, InterruptIcon, TankIcon } from "../../src/icons/game";

export const wide = true;

export default function Example() {
  return (
    <AtlasPhaseTrack
      label="The fight by the second" duration={300}
      phases={[{ at: 0, label: "Gate" }, { at: 110, label: "Storm" }, { at: 220, label: "Last stand" }]}
      lanes={[
        { id: "hit", label: "Heavy strike", icon: <TankIcon size={16} />, color: "#d98a4b", marks: [12, 42, 72, 102, 132, 162, 192, 228, 252, 276].map((at) => ({ at, label: "Heavy strike" })) },
        { id: "wave", label: "Wave", icon: <DodgeIcon size={16} />, color: "#5b9be0", marks: [30, 85, 140, 195, 240].map((at) => ({ at, label: "Wave", length: 9 })) },
        { id: "cast", label: "Shadow bolt", icon: <InterruptIcon size={16} />, color: "#a878e0", marks: [20, 55, 95, 125, 170, 210].map((at) => ({ at, label: "Shadow bolt" })) },
        { id: "burst", label: "Burst", icon: <DamageIcon size={16} />, color: "#6fae6a", marks: [{ at: 5, label: "Burst", length: 20 }, { at: 222, label: "Burst", length: 40 }] },
      ]}
    />
  );
}
