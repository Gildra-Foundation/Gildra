import { AtlasFrameShell, AtlasHero } from "../../src";

export const wide = true;

export default function Example() {
  return (
    <AtlasFrameShell as="div" art="/art/scenes/forever/the-drowned-city-classic.webp" className="shell">
      <AtlasHero as="h2" title="The Drowned City" lede="Six bosses under the lagoon." />
    </AtlasFrameShell>
  );
}
