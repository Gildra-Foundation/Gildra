// Generated from app/(site)/wow/mists/talents/[class]/page.tsx by npm run routes:mirror — edit the English page.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MistsClassTalentsPage } from "@/components/wow/mists/MistsTalentsPage";
import { mistsClass, mistsClasses } from "@/lib/wow/mists/data";
import { parseMistsBuild } from "@/lib/wow/mists/types";
import { familyWords } from "@/lib/seo/pageWords";
import { pageMetadata } from "@/lib/seo/pages";

const lang = "ru";
type Props = { params: Promise<{ class: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamicParams = false;
export const generateStaticParams = () => mistsClasses.map(cls => ({ class: cls.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cls = mistsClass((await params).class);
  return cls ? pageMetadata(lang, `/wow/mists/talents/${cls.slug}`, familyWords.mistsTalents(lang, cls.name[lang])) : {};
}
export default async function Page({ params, searchParams }: Props) {
  const cls = mistsClass((await params).class);
  if (!cls) notFound();
  const query = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  return <MistsClassTalentsPage lang={lang} cls={cls} build={parseMistsBuild(cls, one(query.spec), one(query.talents))} />;
}
