"use client";

import { useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import { AtlasLinkButton } from "@gildra/atlas-ui/AtlasButton";
import { FooterNavigation } from "@/components/atlas/FooterNavigation";
import type { Lang } from "@/lib/i18n-paths";
import { notFoundCopy } from "./notFoundCopy";

const subscribe = () => () => {};

/** A 404 does not know its own address on the server: the browser tells whether it was a page of Forever. */
const useForeverAddress = () => useSyncExternalStore(subscribe, () => /^\/(ru\/)?wow\/forever(\/|$)/.test(location.pathname), () => false);

export function NotFoundActions({ locale }: { locale: Lang }) {
  const text = notFoundCopy[locale], prefix = locale === "ru" ? "/ru" : "";
  if (useForeverAddress()) return <>
    <AtlasLinkButton variant="primary" href={`${prefix}/wow/forever`}>Forever</AtlasLinkButton>
    <AtlasLinkButton href={`${prefix}/wow/forever/library`}>{text.library}</AtlasLinkButton>
  </>;
  return <>
    <AtlasLinkButton variant="primary" href={prefix || "/"} iconAfter={<ArrowRight aria-hidden="true" />}>{text.hub}</AtlasLinkButton>
    <AtlasLinkButton href={`${prefix}/wow/mythic-plus`}>{text.mythic}</AtlasLinkButton>
  </>;
}

export function NotFoundFooterLinks({ locale }: { locale: Lang }) {
  return <FooterNavigation locale={locale} forever={useForeverAddress()} />;
}
