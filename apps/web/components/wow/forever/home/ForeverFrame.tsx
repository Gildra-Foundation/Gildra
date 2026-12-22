import type { ReactNode } from "react";
import { FooterNavigation } from "@/components/atlas/FooterNavigation";
import { ClassicFrame } from "@/components/classic/atlas/ClassicFrame";
import type { Lang } from "@/lib/i18n-paths";
import { ForeverLanguageLinks } from "../ForeverLanguageLinks";
import { ForeverMotion } from "./ForeverMotion";
import styles from "./forever.module.css";

/** The frame of the Forever hub: its scene, the arrival of the cards and the Forever footer. */
export function ForeverFrame({ lang, children, className }: { lang: Lang; children: ReactNode; className?: string }) {
  return <ClassicFrame lang={lang} scene="forever" className={className ? `${styles.page} ${className}` : styles.page} dataAttributes={{ "data-forever": "hub" }}
    footer={{ links: <FooterNavigation locale={lang} forever />, language: <ForeverLanguageLinks lang={lang} /> }}>
    <ForeverMotion />
    {children}
  </ClassicFrame>;
}
