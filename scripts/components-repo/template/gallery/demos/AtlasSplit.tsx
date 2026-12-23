import { AtlasChart, AtlasMetaList, AtlasSection, AtlasSplit } from "../../src";

export const wide = true;

export default function Example() {
  return (
    <AtlasSplit weights={[3, 2]}>
      <AtlasSection level={3} title="Runs by role">
        <AtlasChart label="Runs by role" unit="%" data={[{ key: "t", label: "Tank", value: 24 }, { key: "h", label: "Healer", value: 21 }, { key: "d", label: "Damage", value: 55 }]} />
      </AtlasSection>
      <AtlasSection level={3} title="Rules">
        <AtlasMetaList columns={2} items={[{ label: "Timer", value: "32:00" }, { label: "Group", value: "5 players" }]} />
      </AtlasSection>
    </AtlasSplit>
  );
}
