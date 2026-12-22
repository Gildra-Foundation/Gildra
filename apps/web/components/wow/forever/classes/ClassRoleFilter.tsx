"use client";
import { useState } from "react";
import { DamageIcon, HealerIcon, TankIcon } from "@gildra/atlas-ui/icons/game";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";

type Value = "all" | "tank" | "healer" | "damage";
const icons = { tank: <TankIcon size={16} />, healer: <HealerIcon size={16} />, damage: <DamageIcon size={16} /> };

/**
 * The role filter of the class roster: it marks the roster, and CSS (classes.module.css) hides
 * the trees of other roles and the classes without them. Without JavaScript all stay.
 */
export function ClassRoleFilter({ target, label, labels }: { target: string; label: string; labels: Record<Value, string> }) {
  const [value, setValue] = useState<Value>("all");
  return <AtlasSegmented size="sm" aria-label={label} value={value}
    onValueChange={next => {
      setValue(next as Value);
      document.getElementById(target)?.setAttribute("data-role-filter", next);
    }}
    options={(Object.keys(labels) as Value[]).map(key => ({ value: key, label: labels[key], icon: key === "all" ? undefined : icons[key] }))} />;
}
