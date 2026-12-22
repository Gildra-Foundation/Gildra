"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";
import { TalentsIcon } from "@gildra/atlas-ui/icons/sections";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { dungeonCalculatorCopy } from "./dungeonCalculatorCopy";

// The dialogs, the player catalogue and the talent decoder load on the first open (warmed on hover/focus).
const loadFlow = () => import("./DungeonTalentCalculatorFlow").then(module => module.DungeonTalentCalculatorFlow);
const CalculatorFlow = dynamic(loadFlow, { ssr: false });

export function DungeonTalentCalculatorButton({ locale, themeClassName }: { locale: "ru" | "en"; themeClassName?: string }) {
  const [open, setOpen] = useState(false), id = useId();
  function close() { setOpen(false); requestAnimationFrame(() => document.getElementById(id)?.focus()); }
  return <>
    <AtlasButton id={id} icon={<TalentsIcon size={18} />} aria-haspopup="dialog" aria-expanded={open} data-testid="dungeon-talent-calculator" onPointerEnter={() => void loadFlow()} onFocus={() => void loadFlow()} onClick={() => setOpen(true)}>{dungeonCalculatorCopy[locale].title}</AtlasButton>
    {open && <CalculatorFlow themeClassName={themeClassName} locale={locale} onClose={close} />}
  </>;
}
