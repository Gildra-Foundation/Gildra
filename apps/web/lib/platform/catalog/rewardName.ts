/** Reward rows are already localized by the entity endpoint. Ignore internal package titles. */
export function rewardName(blocks?: Record<string, unknown>[]) {
  const items = blocks?.find(block => block.type === "quest_reward_package")?.items;
  if (!Array.isArray(items)) return "";
  const names = items.flatMap(item => {
    const name = typeof item?.name === "string" ? item.name.trim() : "";
    if (!name) return [];
    return [item.quantity > 1 ? `${name} ×${item.quantity}` : name];
  });
  return names.length > 2 ? `${names.slice(0, 2).join(", ")} +${names.length - 2}` : names.join(", ");
}
