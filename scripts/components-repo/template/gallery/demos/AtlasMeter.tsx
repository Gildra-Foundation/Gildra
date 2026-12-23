import { AtlasChange, AtlasMeter, AtlasMeterValue, AtlasSparkline, AtlasTable } from "../../src";

const specs = [
  { name: "Frost Mage", score: 3412, share: 8, change: 2, weeks: [3010, 3120, 3090, 3240, 3300, 3412], color: "#5b9be0" },
  { name: "Outlaw Rogue", score: 3305, share: 5, change: -1, weeks: [3280, 3350, 3360, 3330, 3340, 3305], color: "#d9c04b" },
  { name: "Balance Druid", score: 3120, share: 3, change: 0, weeks: [2980, 3020, 3110, 3090, 3120, 3120], color: "#d98a4b" },
];

export default function Example() {
  return (
    <AtlasTable label="Specializations" layout="cards" rows={specs} rowKey={(spec) => spec.name} columns={[
      { key: "name", header: "Specialization", rowHeader: true, cell: (spec) => spec.name },
      { key: "score", header: "Score", numeric: true, cell: (spec) => <AtlasMeterValue value={spec.score} max={3500} color={spec.color}>{spec.score.toLocaleString("en")}</AtlasMeterValue> },
      { key: "share", header: "Groups", numeric: true, cell: (spec) => <>{spec.share}%<AtlasMeter value={spec.share} max={10} /></> },
      { key: "change", header: "Place", numeric: true, cell: (spec) => <AtlasChange value={spec.change} locale="en" hint="since last week" /> },
      { key: "weeks", header: "Weeks", cell: (spec) => <AtlasSparkline values={spec.weeks} label={`${spec.name}, six weeks`} color={spec.color} /> },
    ]} />
  );
}
