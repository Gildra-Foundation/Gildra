import type { Metadata } from "next";
import { getMidnightClass, getMidnightClassSpec } from "@/lib/data/wow";
import { pageMetadata } from "@/lib/seo/pages";
import { familyWords } from "@/lib/seo/pageWords";
import type { Lang as Locale } from "@/lib/i18n-paths";

export function classMetadata(locale: Locale, classSlug: string): Metadata {
  const entry = getMidnightClass(classSlug);
  if (!entry) return {};
  const name = locale === "ru" ? entry.nameRu : entry.nameEn;
  return pageMetadata(locale, `/wow/classes/${entry.slug}`, familyWords.class(locale, name));
}

export function specMetadata(locale: Locale, classSlug: string, specSlug: string): Metadata {
  const spec = getMidnightClassSpec(classSlug, specSlug);
  if (!spec) return {};
  const name = locale === "ru" ? spec.specNameRu : spec.specName;
  const cls = locale === "ru" ? spec.classNameRu : spec.className;
  return pageMetadata(locale, `/wow/classes/${spec.classSlug}/${spec.slug}`, familyWords.spec(locale, name, cls));
}
