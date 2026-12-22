// Generated from app/(site)/wow/raids/march-on-queldanas/page.tsx by npm run routes:mirror — edit the English page.
import { QueldanasPage } from "@/components/wow/raid/QueldanasPage";
import { fixedPageMetadata } from "@/lib/seo/pages";

// A route of its own rather than the [raid] route: one dynamic route for three raid
// pages shipped the client code of all three with each of them.
export const metadata = fixedPageMetadata("ru", "/wow/raids/march-on-queldanas");

export default function Page() {
  return <QueldanasPage locale="ru" />;
}
