import { AtlasButton, AtlasField, AtlasInput, AtlasPanel } from "../../src";

export default function Example() {
  return (
    <AtlasPanel tone="raised">
      <div className="stack">
        <AtlasField label="Character" htmlFor="who"><AtlasInput id="who" placeholder="Aria, Silverport" /></AtlasField>
        <AtlasButton variant="primary">Show the gear</AtlasButton>
      </div>
    </AtlasPanel>
  );
}
