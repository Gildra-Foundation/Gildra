"use client";

import { useState } from "react";
import { HeartPulse, LayoutGrid, Shield, Swords } from "lucide-react";
import styles from "./classes.module.css";
import { AtlasSegmented } from "@gildra/atlas-ui/AtlasSegmented";
import { swapMotionAllowed, swapDirection, SWAP_MS, SWAP_EASE } from "@gildra/atlas-ui/swapMotion";

type Value = "all" | "tank" | "healer" | "damage";
const icons = { all: LayoutGrid, tank: Shield, healer: HeartPulse, damage: Swords };

/**
 * The role filter of the class roster: it marks the roster, and CSS (classes.module.css) hides
 * the trees of other roles and the classes without them. Without JavaScript all stay.
 */
export function ClassRoleFilter({ target, label, labels }: { target: string; label: string; labels: Record<Value, string> }) {
  const [value, setValue] = useState<Value>("all");
  return <AtlasSegmented className={styles.roleFilter} size="sm" aria-label={label} value={value}
    onValueChange={next => {
      const role = next as Value;
      const roster = document.getElementById(target);
      if (role === value) return;
      setValue(role);
      roster?.setAttribute("data-role-filter", role);
      if (!roster || !swapMotionAllowed(roster)) return;
      // Only animate cards in view. Fading the entire roster on every click flashes
      // the background, especially when quickly stepping through the roles.
      const offset = swapDirection(Object.keys(labels), value, role) * 8;
      const visible = Array.from(roster.children).filter(card => {
        const rect = card.getBoundingClientRect();
        return rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
      });
      for (const card of visible) {
        const previous = card.getAnimations().find(animation => animation.id === "role-change");
        const opacity = previous ? getComputedStyle(card).opacity : ".72";
        previous?.cancel();
        card.animate([{ opacity, translate: `${offset}px 0` }, { opacity: 1, translate: "0 0" }],
          { id: "role-change", duration: SWAP_MS, easing: SWAP_EASE });
      }
    }}
    options={(Object.keys(labels) as Value[]).map(key => {
      const Icon = icons[key];
      return { value: key, label: labels[key], icon: <Icon size={16} aria-hidden /> };
    })} />;
}
