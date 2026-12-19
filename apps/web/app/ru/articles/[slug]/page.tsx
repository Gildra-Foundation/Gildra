import { Page, meta } from "@/components/articles/Pages";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return meta("ru", (await params).slug);
}
export default async function Detail({ params }: Props) {
  return <Page lang="ru" slug={(await params).slug} />;
}
