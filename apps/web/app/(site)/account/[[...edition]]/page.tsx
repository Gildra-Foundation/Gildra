import { notFound } from "next/navigation";
import { AccountPage } from "@/components/arcana/AccountPage";

export const metadata = { title: "My Arcana — WowArcana", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ edition?: string[] }> }) {
  const { edition = [] } = await params;
  const [version] = edition;
  if (edition.length > 1 || (version && version !== "retail" && version !== "forever")) notFound();
  return <AccountPage lang="en" edition={version === "forever" || version === "retail" ? version : undefined} />;
}
