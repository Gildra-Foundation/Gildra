import { useState } from "react";
import { Search } from "lucide-react";
import { AtlasCheckbox, AtlasField, AtlasGrid, AtlasInput, AtlasRange, AtlasSelect } from "../../src";

export const wide = true;

export default function Example() {
  const [level, setLevel] = useState(260);
  return (
    <AtlasGrid min={230} fit>
      <AtlasField label="Character" htmlFor="character" hint="Name and realm"><AtlasInput id="character" icon={<Search size={16} />} placeholder="Aria, Silverport" /></AtlasField>
      <AtlasField label="Key level" htmlFor="level" error="Enter a level from 2 to 30"><AtlasInput id="level" defaultValue="99" inputMode="numeric" aria-invalid /></AtlasField>
      <AtlasField label="Difficulty" htmlFor="difficulty"><AtlasSelect id="difficulty" defaultValue="hard"><option value="normal">Normal</option><option value="hard">Hard</option></AtlasSelect></AtlasField>
      <AtlasField label="Season" htmlFor="season"><AtlasSelect id="season" disabled><option>Season 2</option></AtlasSelect></AtlasField>
      <AtlasField label={`Item level from ${level}`} htmlFor="item-level"><AtlasRange id="item-level" min={200} max={290} value={level} onChange={(event) => setLevel(Number(event.target.value))} /></AtlasField>
      <div className="stack"><AtlasCheckbox label="Only timed runs" defaultChecked /><AtlasCheckbox label="With a voice chat" description="Closed on this realm" disabled /></div>
    </AtlasGrid>
  );
}
