import type { SavedRotationCombo } from "@/lib/platform/rotation/types";

export function editSavedRotation(combo: SavedRotationCombo, name: string, sequence: string[], updatedAt: number): SavedRotationCombo {
  const renamed = { ...combo, name: name.trim(), nameSource: "custom" as const, updatedAt };
  if (combo.sequence.length === sequence.length && sequence.every((id, i) => combo.sequence[i] === id)) return renamed;
  // A trace and its verification belong to the exact original ordering.
  return {
    ...renamed, sequence: [...sequence], sequenceSource: "custom-apl",
    dps: 0, engine: "not-simulated", verified: undefined, verificationDelta: undefined,
  };
}
