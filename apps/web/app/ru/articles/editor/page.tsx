import { Page } from "@/components/articles/Pages";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default function Edit() {
  return <Page lang="ru" editor />;
}
