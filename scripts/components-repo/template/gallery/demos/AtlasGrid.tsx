import { AtlasGrid, AtlasTile } from "../../src";
import { AuctionIcon, RaidsIcon } from "../../src/icons/sections";

export default function Example() {
  return (
    <AtlasGrid min={200} fit>
      <AtlasTile href="#raids" icon={<RaidsIcon size={20} />} title="Raids" text="Bosses and loot" />
      <AtlasTile href="#auction" icon={<AuctionIcon size={20} />} title="Auction" text="Prices by realm" />
    </AtlasGrid>
  );
}
