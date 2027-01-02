// The way to a place in Chautari for the arrow on the ground: straight there when nothing is
// between, or round the buildings by way of a few open corners.
import type { Point } from '../lounge/life';
import { onBuilding } from '../lounge/village';

const corners: Point[] = [
  { x: 5.75, z: -33 }, { x: 5.75, z: -24 }, { x: 14, z: 5 }, { x: 14, z: 14.5 }, { x: 27.7, z: 5 }, { x: 27.7, z: 14.5 },
  { x: 43.5, z: 4.5 }, { x: 43.5, z: 14.5 }, { x: 55, z: 4.5 }, { x: 55, z: 15 }, { x: -6, z: 5 }, { x: -6, z: 20 }, { x: 32, z: 20 }, { x: 55, z: 30 }, { x: 14, z: 30 },
];
function open(a: Point, b: Point) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  for (let s = 0.5; s < d; s += 0.5) if (onBuilding(a.x + ((b.x - a.x) * s) / d, a.z + ((b.z - a.z) * s) / d, d - s < 1.2 ? 0.2 : 0.6)) return false;
  return true;
}
/** The next point to walk towards, and the metres left. Straight at the goal if there is no way round. */
export function wayTo(from: Point, goal: Point): { point: Point; metres: number } {
  const all = [from, ...corners, goal],
    last = all.length - 1;
  const far = all.map(() => Infinity),
    back = all.map(() => -1),
    done = new Set<number>();
  far[0] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k <= last; k++) if (!done.has(k) && far[k] < Infinity && (i < 0 || far[k] < far[i])) i = k;
    if (i < 0) return { point: goal, metres: Math.hypot(goal.x - from.x, goal.z - from.z) };
    if (i === last) break;
    done.add(i);
    for (let k = 1; k <= last; k++) {
      const d = far[i] + Math.hypot(all[k].x - all[i].x, all[k].z - all[i].z);
      if (!done.has(k) && d < far[k] && open(all[i], all[k])) [far[k], back[k]] = [d, i];
    }
  }
  let i = last;
  while (back[i] > 0) i = back[i];
  return { point: all[i], metres: far[last] };
}
