"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { copyText } from "@gildra/atlas-ui/clipboard";
import styles from "./leaderboard.module.css";

type Labels = { label: string; copied: string; failed: string };

/** Copies an in-game talent loadout string (paste it into the game's talent import). */
export function CopyLoadoutButton({ loadout, labels }: { loadout: string; labels: Labels }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  async function copy() {
    try {
      await copyText(loadout);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
    window.setTimeout(() => setStatus("idle"), 1800);
  }
  return (
    <button type="button" className={styles.copy} onClick={copy} data-status={status}>
      {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{status === "copied" ? labels.copied : status === "error" ? labels.failed : labels.label}</span>
    </button>
  );
}
