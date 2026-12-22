// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { WorldMapPage } from "@/components/wow/worldMap/WorldMapPage";
import { worldMapMetadata } from "@/lib/seo/worldMapMetadata";

export const metadata = worldMapMetadata("en", null);

export default function WorldMapRoute() {
  return <WorldMapPage lang="en" />;
}
