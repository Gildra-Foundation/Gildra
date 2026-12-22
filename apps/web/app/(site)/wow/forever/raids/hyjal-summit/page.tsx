// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ForeverRaidGuide } from "@/components/wow/forever/raids/ForeverRaidGuide";
import { foreverRaidMetadata } from "@/lib/seo/foreverDungeonMetadata";

export const metadata = foreverRaidMetadata("en", "hyjal-summit");
export default function Page() { return <ForeverRaidGuide lang="en" slug="hyjal-summit" />; }
