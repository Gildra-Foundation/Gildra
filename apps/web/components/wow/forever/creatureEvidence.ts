type LevelSource = {
  level: string;
  tooltipLevel?: string;
  observedHealth?: { levels: { level: number }[] };
  combatStats?: { level: number }[];
};

export function conflictingLevels(person: LevelSource) {
  const logged = new Set([
    ...(person.observedHealth?.levels ?? []).map(row => row.level),
    ...(person.combatStats ?? []).map(row => row.level),
  ]);
  const [min, max = min] = person.level.split(/[-–]/).map(Number);
  if (!person.tooltipLevel && ![...logged].some(level => level < min || level > max)) return;
  return [...logged].sort((a, b) => a - b);
}
