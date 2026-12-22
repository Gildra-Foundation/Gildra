"use client";
import { useState } from "react";

/**
 * The choice of a navigation switch. It shows on the click, before its page arrives, and
 * holds until the address has moved on (or another choice is made).
 */
export function useChosen<T>(path: string, current: T) {
  const [chosen, setChosen] = useState<{ value: T; from: string } | null>(null);
  // Forgotten once the address moves: coming Back to this page must not bring the old choice up again.
  if (chosen && chosen.from !== path) setChosen(null);
  const shown = chosen && chosen.from === path ? chosen.value : current;
  return [shown, (value: T) => setChosen({ value, from: path })] as const;
}
