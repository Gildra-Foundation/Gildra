import Link from "next/link";
import { MapPinned } from "lucide-react";
import { p, type Lang } from "@/lib/i18n-paths";
import { entranceTarget } from "./entranceTarget";
import { instanceCopy } from "./instanceCopy";
import { instanceName } from "./instanceLocalization";
import styles from "./shared/forever.module.css";

export function EntranceLink({ slug, lang }: { slug: string; lang: Lang }) {
  const target = entranceTarget(slug);
  if (!target) return null;
  const label = instanceCopy[lang].onWorldMap;
  return <Link className={styles.entranceLink} prefetch={false}
    aria-label={label + " · " + instanceName(target.name, lang)}
    href={p(lang, "/wow/map") + "?era=" + target.era + "&entrance=" + slug}>
    <MapPinned size={17} aria-hidden />{label}
  </Link>;
}
