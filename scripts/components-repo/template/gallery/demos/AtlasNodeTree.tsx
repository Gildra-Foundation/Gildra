import { useState } from "react";
import { AtlasButton, AtlasNodeTree, type AtlasTreeNode, type AtlasTreeRanks } from "../../src";
import { BossIcon, DamageIcon, DispelIcon, DodgeIcon, HealerIcon, InterruptIcon, TankIcon, TimerIcon } from "../../src/icons/game";

const nodes: AtlasTreeNode[] = [
  { id: "guard", name: "Guard", x: 50, y: 9, icon: <TankIcon /> },
  { id: "kick", name: "Quick kick", x: 24, y: 31, icon: <InterruptIcon />, maxRank: 2, after: ["guard"] },
  { id: "step", name: "Side step", x: 76, y: 31, icon: <DodgeIcon />, maxRank: 2, after: ["guard"] },
  { id: "cleanse", name: "Cleanse", x: 12, y: 55, icon: <DispelIcon />, after: ["kick"], shape: "round" },
  { id: "strike", name: "Heavy strike", x: 50, y: 55, icon: <DamageIcon />, maxRank: 3, after: ["kick", "step"] },
  { id: "haste", name: "Haste", x: 88, y: 55, icon: <TimerIcon />, after: ["step"], shape: "round" },
  { id: "mend", name: "Mend", x: 24, y: 88, icon: <HealerIcon />, after: ["cleanse", "strike"] },
  { id: "crown", name: "Crown of the boss", x: 68, y: 88, icon: <BossIcon />, after: ["strike", "haste"], shape: "round" },
];
const start: AtlasTreeRanks = { guard: 1, kick: 2, strike: 1 };

export default function Example() {
  const [ranks, setRanks] = useState(start);
  return (
    <div className="stack tree">
      <AtlasNodeTree label="Talents" nodes={nodes} ranks={ranks} onRanksChange={setRanks} points={9} aspect="4 / 3" />
      <div className="row"><AtlasButton size="sm" onClick={() => setRanks({})}>Clear</AtlasButton><AtlasButton size="sm" variant="ghost" onClick={() => setRanks(start)}>Example build</AtlasButton></div>
    </div>
  );
}
