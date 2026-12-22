import type { ComponentProps } from "react";
import { AtlasHero } from "@/components/classic/atlas/AtlasHero";
import styles from "./forever.module.css";

/** The heading of the hub: the promise, one line of text and the counters. */
export function ForeverHero({ className, ...hero }: Pick<ComponentProps<typeof AtlasHero>, "title" | "lede" | "actions" | "className">) {
  return <AtlasHero {...hero} className={className ? `${styles.hero} ${className}` : styles.hero} />;
}
