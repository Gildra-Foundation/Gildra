import { AtlasButton, AtlasNotice } from "../../src";

export default function Example() {
  return (
    <div className="stack">
      <AtlasNotice tone="caution" title="The realm is offline">Prices are from an hour ago.</AtlasNotice>
      <AtlasNotice title="This build is for the last patch" action={<AtlasButton size="sm">Show the new one</AtlasButton>}>Two of its talents have moved.</AtlasNotice>
    </div>
  );
}
