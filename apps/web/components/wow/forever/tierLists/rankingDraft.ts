export function readRankingDraft(raw: string | null): Record<string, string[]> | undefined {
  if (!raw) return;
  try {
    const placement = JSON.parse(raw);
    if (placement && ['S', 'A', 'B', 'C'].every(tier =>
      Array.isArray(placement[tier]) && placement[tier].every((id: unknown) => typeof id === 'string')
    )) return placement;
  } catch { /* An unreadable draft falls back to the published order. */ }
}
