import { useState } from "react";
import { AtlasSegmented, AtlasSwap } from "../../src";

const notes: Record<string, string> = { tank: "Turn the boss to the wall.", healer: "Keep one cooldown for the third wave.", damage: "Kill the left bell first." };
const roles = Object.keys(notes);

export default function Example() {
  const [role, setRole] = useState("tank");
  const [direction, setDirection] = useState(0);
  return (
    <div className="stack">
      <div className="row"><AtlasSegmented aria-label="Role" value={role} onValueChange={(next) => { setDirection(Math.sign(roles.indexOf(next) - roles.indexOf(role))); setRole(next); }} options={roles.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} /></div>
      <AtlasSwap swapKey={role} direction={direction}><p>{notes[role]}</p></AtlasSwap>
    </div>
  );
}
