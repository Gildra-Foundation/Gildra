// Generated from app/(site)/library/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LibraryLanding } from "@/components/library/LibraryLanding";
import { PageShell } from "@/components/layout/PageShell";
import type { Lang } from "@/lib/i18n-paths";
import { p } from "@/lib/i18n-paths";
import { libraryProduct, libraryProductPath } from "@/lib/library/product";
import { getLibraryLandingData, requireCatalogSession } from "@/lib/library/server";
import { pageWords } from "@/lib/seo/pageWords";
import { pageMetadata } from "@/lib/seo/pages";

const lang: Lang = "ru";
type PageProps = { searchParams: Promise<{ product?: string }> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const product = libraryProduct((await searchParams).product);
  if (!product) notFound();
  return pageMetadata(lang, libraryProductPath("/library", product), pageWords["/library"][lang]);
}

export default async function LibraryPage({ searchParams }: PageProps) {
  const product = libraryProduct((await searchParams).product);
  if (!product) notFound();
  await requireCatalogSession(p(lang, libraryProductPath("/library", product)));
  const data = await getLibraryLandingData(({ en: "en_US", ru: "ru_RU" } as const)[lang], product);
  return <PageShell lang={lang} frame><LibraryLanding lang={lang} selectedProduct={product} {...data} /></PageShell>;
}
