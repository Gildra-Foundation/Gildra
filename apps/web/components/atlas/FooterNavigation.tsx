"use client";
import { useMediaQuery } from "@/lib/client/useMediaQuery";
import Link from "next/link";
import { p } from "@/lib/i18n-paths";
import { footerGroups, foreverFooterGroups } from "./footerLinks";
import styles from "./AtlasFrame.module.css";

/** A client component so that pages and their loading screens send its name, not four kilobytes of links each. */
export function FooterNavigation({ locale, forever = false, mists = false }: { locale: "en" | "ru"; forever?: boolean; mists?: boolean }) {
  const groups = forever ? foreverFooterGroups(locale) : footerGroups(locale, mists);
  const desktop = useMediaQuery("(min-width: 721px)");
  return <>{groups.map(group => {
    const links = <ul>{group.links.map(link => <li key={link.href}><Link href={p(locale, link.href)} prefetch={false}>{link.label[locale]}</Link></li>)}</ul>;
    return desktop
      ? <section key={group.id} className={styles.footerGroup} data-footer-group={group.id}><h2>{group.title}</h2>{links}</section>
      : <details key={group.id} className={styles.footerGroup} data-footer-group={group.id}><summary><h2>{group.title}</h2></summary>{links}</details>;
  })}</>;
}
