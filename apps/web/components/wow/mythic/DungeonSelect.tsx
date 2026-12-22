"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { AtlasSelect } from "@gildra/atlas-ui/AtlasField";

/** Jump to another dungeon of the season without going back to the list. */
export function DungeonSelect({ value, options, label }: { value: string; options: { href: string; name: string }[]; label: string }) {
  const router = useRouter();
  const [busy, go] = useTransition();
  return <AtlasSelect aria-label={label} value={value} disabled={busy} onChange={(event) => { const href = event.target.value; go(() => router.push(href)); }}>
    {options.map((option) => <option key={option.href} value={option.href}>{option.name}</option>)}
  </AtlasSelect>;
}
