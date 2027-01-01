"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import styles from "./library.module.css";

function subscribe(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

const getHash = () => window.location.hash;
const serverHash = () => "";

/** Client navigation and streamed pages can resolve the fragment before the list exists. */
export function SpellRanks({ label, descriptions }: { label: string; descriptions: string[] }) {
  const hash = useSyncExternalStore(subscribe, getHash, serverHash);
  const selected = useRef<HTMLLIElement>(null);
  useEffect(() => {
    selected.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [hash, descriptions]);

  return <ol className={styles.spellRanks}>
    {descriptions.map((description, index) => {
      const id = `rank-${index + 1}`;
      const current = hash === "#" + id;
      return <li key={id} id={id} ref={current ? selected : undefined} aria-current={current ? "location" : undefined}>
        <strong>{label} {index + 1}</strong> {description}
      </li>;
    })}
  </ol>;
}
