import { AtlasFillGrid, AtlasTile } from "../../src";

export default function Example() {
  return (
    <AtlasFillGrid min={240} as="ol" label="Bosses">
      <AtlasTile href="#gatekeeper" index={1} title="Gatekeeper" text="Stop the second cast" />
      <AtlasTile href="#warden" index={2} title="Warden" text="Spread before the wave" />
      <AtlasTile href="#archivist" index={3} title="Archivist" text="Save the big cooldowns" />
    </AtlasFillGrid>
  );
}
