// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { DreamriftPage } from "@/components/wow/raid/DreamriftPage";
import { fixedPageMetadata } from "@/lib/seo/pages";

// A route of its own rather than the [raid] route: one dynamic route for three raid
// pages shipped the client code of all three with each of them.
export const metadata = fixedPageMetadata("en", "/wow/raids/the-dreamrift");

export default function Page() {
  return <DreamriftPage locale="en" />;
}
