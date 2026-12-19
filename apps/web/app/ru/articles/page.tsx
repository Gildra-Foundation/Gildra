import { Page, meta } from "@/components/articles/Pages";
export const dynamic = "force-dynamic";
export function generateMetadata() {
  return meta("ru");
}
export default function Index() {
  return <Page lang="ru" />;
}
