import type { MdtDataset, MdtNode } from "@/lib/data/wow/mythicReview.types";

/** A broken author import must not turn spawn groups into an invented route. */
export function pullMapModel(data: MdtDataset) {
  const authored = data.route.status === "dataset-matched" && data.route.pulls.length > 0;
  const byId = new Map(data.nodes.map(node => [node.id, node]));
  const groups = new Map<string, MdtNode[]>();
  if (!authored) for (const node of data.nodes) {
    const key = `${node.floor}:${node.group}`;
    groups.set(key, [...(groups.get(key) ?? []), node]);
  }
  const pulls = (authored ? data.route.pulls.map(ids => ids.flatMap(id => byId.has(id) ? [byId.get(id)!] : [])) : [...groups.values()]).filter(members => members.length);
  const floors = [...new Set(data.nodes.map(node => node.floor))].sort((a, b) => a - b);
  return { authored, pulls, floors };
}

export function pullPosition(members: MdtNode[], floor: number) {
  const local = members.filter(node => node.floor === floor);
  return local.length ? {
    x: local.reduce((sum, node) => sum + node.x, 0) / local.length,
    y: local.reduce((sum, node) => sum + node.y, 0) / local.length,
    count: local.length,
    boss: local.every(node => node.boss),
  } : null;
}

type Point = { x: number; y: number };
const spacing = 46; // 44px button plus a gutter for fractional CSS pixels.

/**
 * Separate labels on the 3:2 MDT image without editing its route. Both buttons
 * move away from a collision, including when two floors share a position.
 * Work in screen pixels and return percentages, independent of active state.
 */
export function pullLabels(points: readonly Point[], width: number) {
  const height = width * 2 / 3;
  const bound = (value: number, size: number) => Math.max(spacing / 2, Math.min(value, size - spacing / 2));
  const labels = points.map(({ x, y }) => ({ x: bound(x * width / 100, width), y: bound(y * height / 100, height) }));
  for (let pass = 0; pass < 48; pass++) {
    let moved = false;
    for (let i = 0; i < labels.length; i++) {
      const a = labels[i];
      for (let j = 0; j < i; j++) {
        const b = labels[j];
        const axis = Math.abs(a.x - b.x) >= Math.abs(a.y - b.y) ? "x" : "y";
        const gap = a[axis] - b[axis];
        if (Math.abs(gap) >= spacing) continue;
        const shift = (spacing - Math.abs(gap)) * (gap < 0 ? -.5 : .5);
        const size = axis === "x" ? width : height;
        a[axis] = bound(a[axis] + shift, size);
        b[axis] = bound(b[axis] - shift, size);
        moved = true;
      }
    }
    if (!moved) break;
  }

  // A tight chain may be wedged against an edge. Try the nearest clear
  // intersection of its neighbours' boundaries instead of stacking buttons.
  const placed: Point[] = [];
  for (const label of labels) {
    const fits = (x: number, y: number) => placed.every((p) => Math.abs(x - p.x) >= 45 || Math.abs(y - p.y) >= 45);
    let best = label;
    if (!fits(label.x, label.y)) {
      const candidates = (axis: keyof Point, size: number) =>
        [label[axis], ...placed.flatMap((p) => [bound(p[axis] - spacing, size), bound(p[axis] + spacing, size)])];
      const ys = candidates("y", height);
      let shortest = Infinity;
      for (const x of candidates("x", width)) for (const y of ys) {
        const distance = (x - label.x) ** 2 + (y - label.y) ** 2;
        if (distance < shortest && fits(x, y)) {
          best = { x, y };
          shortest = distance;
        }
      }
    }
    placed.push(best);
  }
  return placed.map(({ x, y }) => ({ x: x * 100 / width, y: y * 100 / height }));
}
