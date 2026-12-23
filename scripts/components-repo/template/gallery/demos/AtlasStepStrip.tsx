import { useState } from "react";
import { AtlasStepStrip } from "../../src";
import { WorldMapIcon } from "../../src/icons/sections";

const bosses = ["Gatekeeper", "Warden", "Twin bells", "Archivist", "Tower keeper"].map((name) => ({ id: name.toLowerCase().replace(" ", "-"), name }));

export default function Example() {
  const [current, setCurrent] = useState("warden");
  return <AtlasStepStrip label="Bosses" accent="#d98a4b" items={bosses.map((boss) => ({ ...boss, href: `#${boss.id}` }))} current={current} onSelect={(id, event) => { event.preventDefault(); setCurrent(id); }} end={{ href: "#map", label: "Map", icon: <WorldMapIcon size={18} /> }} />;
}
