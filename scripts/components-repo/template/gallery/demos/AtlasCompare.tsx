import { AtlasCompare } from "../../src";

export default function Example() {
  return <AtlasCompare label="Two builds" sides={[{ name: "Single target", color: "#5b9be0" }, { name: "Cleave", color: "#d98a4b" }]} rows={[
    { label: "One enemy", values: [184, 161], format: (value) => `${value}k` },
    { label: "Five enemies", values: [402, 655], format: (value) => `${value}k` },
    { label: "Haste", values: [28, 24], format: (value) => `${value}%` },
    { label: "Time to kill", values: [312, 336], format: (value) => `${Math.floor(value / 60)}:${value % 60}`, lower: true },
  ]} />;
}
