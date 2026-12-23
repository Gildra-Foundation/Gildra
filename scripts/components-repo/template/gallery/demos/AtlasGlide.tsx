import { useState } from "react";
import { AtlasGlide } from "../../src";

export default function Example() {
  const [game, setGame] = useState("Midnight");
  return (
    <AtlasGlide as="div" mark="[aria-pressed=true]" className="glide" role="group" aria-label="Game version">
      {["Midnight", "Forever", "Mists"].map((name) => <button key={name} type="button" aria-pressed={game === name} onClick={() => setGame(name)}>{name}</button>)}
    </AtlasGlide>
  );
}
