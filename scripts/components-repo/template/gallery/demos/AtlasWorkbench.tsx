import { useState } from "react";
import { Search } from "lucide-react";
import { AtlasButton, AtlasEmpty, AtlasField, AtlasInput, AtlasSegmented, AtlasSwap, AtlasTable, AtlasWorkbench } from "../../src";

export const wide = true;

const runs = [
  { name: "North hall", role: "Tank", level: 18, time: "28:41" },
  { name: "Old bridge", role: "Healer", level: 17, time: "31:05" },
  { name: "Glass garden", role: "Damage", level: 16, time: "26:12" },
  { name: "Salt mine", role: "Damage", level: 15, time: "33:58" },
];
const roles = ["All", "Tank", "Healer", "Damage"].map((role) => ({ value: role, label: role }));

export default function Example() {
  const [role, setRole] = useState("All");
  const [query, setQuery] = useState("");
  const rows = runs.filter((run) => (role === "All" || run.role === role) && run.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <AtlasWorkbench width={320} sticky={false} rail={
      <div className="stack">
        <AtlasField label="Route" htmlFor="route"><AtlasInput id="route" icon={<Search size={16} />} value={query} onChange={(event) => setQuery(event.target.value)} /></AtlasField>
        <AtlasSegmented aria-label="Role" options={roles} value={role} onValueChange={setRole} />
      </div>
    }>
      <AtlasSwap swapKey={`${role}/${rows.length}`}>
        {rows.length ? (
          <AtlasTable label="Runs" rows={rows} rowKey={(run) => run.name} columns={[
            { key: "name", header: "Route", rowHeader: true, cell: (run) => run.name },
            { key: "role", header: "Role", cell: (run) => run.role },
            { key: "level", header: "Level", numeric: true, cell: (run) => `+${run.level}` },
            { key: "time", header: "Time", numeric: true, cell: (run) => run.time },
          ]} />
        ) : <AtlasEmpty title="No route matches" action={<AtlasButton onClick={() => { setRole("All"); setQuery(""); }}>Clear the filters</AtlasButton>} />}
      </AtlasSwap>
    </AtlasWorkbench>
  );
}
