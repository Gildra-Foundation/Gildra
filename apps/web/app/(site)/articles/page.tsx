// routes:mirror — app/ru twin is generated from this page (npm run routes:mirror).
import { Page, meta } from "@/components/articles/Pages";

export const dynamic = "force-dynamic";
export function generateMetadata() {
  return meta("en");
}
export default function Index() {
  return <Page lang="en" />;
}
