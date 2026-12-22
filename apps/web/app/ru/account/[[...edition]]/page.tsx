import { notFound } from "next/navigation";
import { AccountPage } from "@/components/arcana/AccountPage";

export const metadata = { title: "Мои персонажи — WowArcana", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ edition?: string[] }> }) {
  const { edition = [] } = await params;
  const [version] = edition;
  if (version==="forever" && edition.length===3 && edition[1]==="characters" && /^forever-[a-zA-Z0-9_-]+$/.test(edition[2])) {
    return <AccountPage lang="ru" edition="forever" characterId={edition[2]} />;
  }
  if (edition.length > 1 || (version && version !== "retail" && version !== "forever")) notFound();
  return <AccountPage lang="ru" edition={version === "forever" || version === "retail" ? version : undefined} />;
}
