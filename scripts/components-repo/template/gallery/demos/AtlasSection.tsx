import { AtlasSection, AtlasTile } from "../../src";

export default function Example() {
  return (
    <AtlasSection level={3} title="Bosses" description="Any order after the gate." aside={<a href="#loot">All loot</a>}>
      <div className="stack">
        <AtlasTile href="#gatekeeper" index={1} title="Gatekeeper" text="Stop the second cast" />
        <AtlasTile href="#warden" index={2} title="Warden" text="Spread before the wave" />
      </div>
    </AtlasSection>
  );
}
