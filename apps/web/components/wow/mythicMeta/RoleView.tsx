"use client";

import { useState, type ReactNode } from "react";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import styles from "./mythicMeta.module.css";

/** Role filter over server-rendered tables: the chosen role takes the full width and shows its extra columns. */
export function RoleView({ label, options, children }: { label: string; options: Array<{ value: string; label: string }>; children: ReactNode }) {
  const [role, setRole] = useState("all");
  return (
    <div className={styles.view} data-role={role}>
      <AtlasSegmented className={styles.filter} aria-label={label} options={options} value={role} onValueChange={setRole} />
      <div className={styles.roles}>{children}</div>
    </div>
  );
}
