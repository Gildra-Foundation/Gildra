export function lootBoss(hash: string, bosses: readonly { id: number }[]) {
  const id = Number(hash.match(/^#loot-(\d+)$/)?.[1]);
  return bosses.some((boss) => boss.id === id) ? id : undefined;
}

export const lootAnchor = (id: number) => id ? `#loot-${id}` : "#loot";
