type Point = { x: number; y: number };

// Every pin scans the same directions in the same order. Only the radius
// of the search ring changes between iterations.
const directions = Array.from({ length: 32 }, (_, i) => {
  const angle = i * Math.PI / 16;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});

// The hanging count tab needs its own vertical clearance, especially on narrow maps.
export function pinMetrics(width: number) {
  if (width > 550) return { radius: 22, badge: 13 };
  return { radius: width < 250 ? 12 : 14, badge: 9 };
}

/** Keep nearby encounters selectable. Offsets are in screen pixels and shrink back to zero as the map is enlarged. */
export function positionPins(points: Point[], width: number, height: number, radius = 14, badge = 0) {
  if (!width || !height) return points.map(() => ({ x: 0, y: 0 }));
  const placed: Point[] = [];
  const clearance = radius * 2 + 1;
  const clearanceSquared = clearance * clearance;
  for (const point of points) {
    const x = point.x * width / 100;
    const y = point.y * height / 100;
    let spot: Point | undefined;
    search: for (let distance = 0; distance <= 340; distance += 3) {
      // All directions coincide at the original location.
      const count = distance === 0 ? 1 : directions.length;
      candidate: for (let i = 0; i < count; i++) {
        const px = x + directions[i].x * distance;
        const py = y + directions[i].y * distance;
        if (px < radius || py < radius || px > width - radius || py > height - radius - badge) continue;
        for (const p of placed) {
          const dx = p.x - px;
          if (Math.abs(dx) >= clearance) continue;
          const dy = Math.max(0, Math.abs(p.y - py) - badge);
          if (dx * dx + dy * dy < clearanceSquared) continue candidate;
        }
        spot = { x: px, y: py };
        break search;
      }
    }
    // A dense phone layout can run out of free spots even when a regular grid fits.
    if (!spot) {
      const cols = Math.floor(width / (2 * radius));
      const rows = Math.floor(height / (2 * radius + badge));
      if (cols * rows >= points.length) {
        const cells = Array.from({ length: cols * rows }, (_, i) => ({
          x: (i % cols + .5) * width / cols,
          y: (Math.floor(i / cols) + .5) * height / rows - badge / 2,
        }));
        return points.map(pin => {
          const distance = (cell: Point) => Math.hypot(cell.x - pin.x * width / 100, cell.y - pin.y * height / 100);
          const nearest = cells.reduce((best, cell, i) => distance(cell) < distance(cells[best]) ? i : best, 0);
          return cells.splice(nearest, 1)[0];
        });
      }
    }
    placed.push(spot ?? { x, y });
  }
  return placed;
}
