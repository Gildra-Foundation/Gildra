import { useState } from "react";
import { AtlasStepStrip, AtlasViewport } from "../../src";
import { WorldMapIcon } from "../../src/icons/sections";

const stops = [
  { id: "gate", name: "Gate", x: 22, y: 66 },
  { id: "bridge", name: "Bridge", x: 47, y: 52 },
  { id: "tower", name: "Tower", x: 71, y: 31 },
];

export default function Example() {
  const [current, setCurrent] = useState<string>();
  return (
    <div className="stack">
      <AtlasStepStrip label="Route" items={stops.map(({ id, name }) => ({ id, name, href: `#${id}` }))} current={current} onSelect={(id, event) => { event.preventDefault(); setCurrent(id); }} end={{ href: "#map", label: "Whole map", icon: <WorldMapIcon size={18} /> }} />
      <AtlasViewport src="/art/scenes/forever/city-of-dalaran-classic.webp" width={1024} height={496} label="Map of the city" activePoint={stops.find((stop) => stop.id === current)}>
        {stops.map((stop, index) => <button key={stop.id} type="button" className="pin" data-active={stop.id === current || undefined} style={{ left: `${stop.x}%`, top: `${stop.y}%` }} aria-label={`${index + 1}. ${stop.name}`} onClick={() => setCurrent(stop.id)}>{index + 1}</button>)}
      </AtlasViewport>
    </div>
  );
}
