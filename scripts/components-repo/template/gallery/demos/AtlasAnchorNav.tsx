import { AtlasAnchorNav } from "../../src";

export default function Example() {
  return <AtlasAnchorNav label="On this page" items={[{ href: "#route", label: "Route" }, { href: "#bosses", label: "Bosses" }, { href: "#loot", label: "Loot" }]} />;
}
