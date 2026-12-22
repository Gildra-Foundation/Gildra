// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { ForeverHome } from "@/components/wow/forever/ForeverHome";
import { fixedPageMetadata } from "@/lib/seo/pages";

export const dynamic = "force-dynamic";
export const metadata = fixedPageMetadata("en", "/wow/forever");
export default function Page() { return <ForeverHome lang="en" />; }
