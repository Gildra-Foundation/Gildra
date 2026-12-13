type Point = { x: number; y: number };

// The hanging count tab needs its own vertical clearance, especially on narrow maps.
export function pinMetrics(width: number) {
  if (width > 550) return { radius: 22, badge: 13 };
  return { radius: width < 250 ? 12 : 14, badge: 9 };
}

/** Keep nearby encounters selectable. Offsets are in screen pixels and shrink back to zero as the map is enlarged. */
export function positionPins(points: Point[], width: number, height: number, radius = 14, badge = 0) {
  if (!width || !height) return points.map(() => ({ x: 0, y: 0 }));
  const placed: Point[] = [];
  for (const point of points) {
    const x = point.x * width / 100;
    const y = point.y * height / 100;
    let spot: Point | undefined;
    search: for (let distance = 0; distance <= 340; distance += 3) {
      for (let i = 0; i < 32; i++) {
        const angle = i * Math.PI / 16;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        if (px < radius || py < radius || px > width - radius || py > height - radius - badge) continue;
        if (placed.every(p => Math.hypot(p.x - px, Math.max(0, Math.abs(p.y - py) - badge)) >= radius * 2 + 1)) {
          spot = { x: px, y: py };
          break search;
        }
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
