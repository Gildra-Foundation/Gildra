// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ForeverRaidGuide, raidMetadata } from "@/components/wow/forever/raids/ForeverRaidGuide";
const lang = "en";
export const metadata = raidMetadata(lang, "barrow-deeps");
export default function Page() { return <ForeverRaidGuide lang={lang} slug="barrow-deeps" />; }
