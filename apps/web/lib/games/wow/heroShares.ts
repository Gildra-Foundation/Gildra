/** Round the larger share once for a complete pair. Preserve unreported players in a partial sample. */
export function heroShares(counts: { id: number; name: string; count: number }[], total: number) {
  const heroes = counts.filter(hero => hero.count > 0).sort((a, b) => b.count - a.count);
  const pair = heroes.length === 2 && heroes[0].count + heroes[1].count === total;
  const first = pair ? Math.round(100 * heroes[0].count / total) : 0;
  return heroes.map(({ id, name, count }, index) => ({
    id, name, share: pair ? (index ? 100 - first : first) / 100 : total ? count / total : 0,
  }));
}
