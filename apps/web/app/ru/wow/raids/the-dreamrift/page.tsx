// Generated from app/(site)/wow/raids/the-dreamrift/page.tsx by npm run routes:mirror — edit the English page.
import { DreamriftPage } from "@/components/wow/raid/DreamriftPage";
import { fixedPageMetadata } from "@/lib/seo/pages";

// A route of its own rather than the [raid] route: one dynamic route for three raid
// pages shipped the client code of all three with each of them.
export const metadata = fixedPageMetadata("ru", "/wow/raids/the-dreamrift");

export default function Page() {
  return <DreamriftPage locale="ru" />;
}
