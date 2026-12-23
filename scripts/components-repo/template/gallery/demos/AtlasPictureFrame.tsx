import { AtlasGrid, AtlasPictureFrame, AtlasFrameRail, atlasRailFrame } from "../../src";

const stone = atlasRailFrame({ src: "/art/frames/forever-maps/blackrock-depths.webp", width: 758, height: 512, bands: [81, 68, 90, 77] }, 18);
const vine = atlasRailFrame({ src: "/art/frames/forever-maps/blackfathom-deeps.webp", width: 762, height: 528, bands: [98, 105, 96, 96] }, 18);

export default function Example() {
  return (
    <AtlasGrid min={240} fit>
      <AtlasPictureFrame frame={stone} sizes="480px" className="framed"><img src="/thumbs/scenes/forever/blackrock-depths-classic.webp" alt="" /></AtlasPictureFrame>
      <div className="framed railed" style={vine.style}><img src="/thumbs/scenes/forever/blackfathom-deeps-classic.webp" alt="" /><AtlasFrameRail frame={vine} /></div>
    </AtlasGrid>
  );
}
