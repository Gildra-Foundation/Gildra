import { AtlasCheckbox, AtlasField, AtlasGrid, AtlasInput, AtlasRange, AtlasSelect } from "../../src";

export const wide = true;

export default function Example() {
  return (
    <AtlasGrid min={230} fit>
      <AtlasField label="Character" htmlFor="character" hint="Name and realm"><AtlasInput id="character" placeholder="Aria, Silverport" /></AtlasField>
      <AtlasField label="Key level" htmlFor="level" error="Enter a level from 2 to 30"><AtlasInput id="level" defaultValue="99" inputMode="numeric" /></AtlasField>
      <AtlasField label="Difficulty" htmlFor="difficulty"><AtlasSelect id="difficulty" defaultValue="hard"><option value="normal">Normal</option><option value="hard">Hard</option></AtlasSelect></AtlasField>
      <div className="stack"><AtlasRange aria-label="Item level" min={0} max={100} defaultValue={60} /><AtlasCheckbox label="Only timed runs" defaultChecked /></div>
    </AtlasGrid>
  );
}
