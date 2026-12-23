import { AtlasAnchorNav } from "../../src";

export default function Example() {
  return <AtlasAnchorNav label="On this page" items={[
    { href: "#route", label: "Route" }, { href: "#bosses", label: "Bosses", count: 8 }, { href: "#loot", label: "Loot", count: 124 },
    { href: "#quests", label: "Quests" }, { href: "#tactics", label: "Tactics by role" },
  ]} />;
}
