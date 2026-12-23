import { AtlasMetaList, AtlasPlate } from "../../src";

const plate = { src: "/art/panels/dungeons/murder-row.webp", slice: [168, 152, 168, 152], rail: [66, 53, 65, 53] } as const;

export default function Example() {
  return (
    <AtlasPlate art={plate} scale={.18}>
      <AtlasMetaList columns={2} items={[{ label: "Timer", value: "32:00" }, { label: "Bosses", value: "4" }, { label: "Two chests", value: "25:36" }, { label: "Three chests", value: "19:12" }]} />
    </AtlasPlate>
  );
}
