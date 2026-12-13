type Point = { x: number; y: number };

/** Keep nearby encounters selectable. Offsets are in screen pixels and shrink back to zero as the map is enlarged. */
export function positionPins(points: Point[], width: number, height: number, radius = 14) {
  const placed: Point[] = [];
  for (const point of points) {
    const x = point.x * width / 100;
    const y = point.y * height / 100;
    let spot = { x, y };
    search: for (let distance = 0; distance <= 340; distance += 5) {
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        if (px < radius || py < radius || px > width - radius || py > height - radius) continue;
        if (placed.every(p => Math.hypot(p.x - px, p.y - py) >= radius * 2 + 2)) {
          spot = { x: px, y: py };
          break search;
        }
      }
    }
    placed.push(spot);
  }
  return placed;
}
