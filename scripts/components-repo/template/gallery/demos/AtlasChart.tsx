import { AtlasChart } from "../../src";

export default function Example() {
  return <AtlasChart label="Runs by role" unit="%" data={[{ key: "t", label: "Tank", value: 24 }, { key: "h", label: "Healer", value: 21 }, { key: "d", label: "Damage", value: 55 }]} />;
}
