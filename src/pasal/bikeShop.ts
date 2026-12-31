// Furniture both bike shops share: stages and platforms for the bikes, price cards, ceiling lights,
// the helmet rack, the workbench with its tool wall, and the repair stand.
import type { V, VillageMesh } from '../lounge/mesh';
import type { Display } from './room';

/** How wide a motorbike's round stage is, from its middle. */
export const stage = 1.55;

const gold = '#ffbb44',
  cream = '#fff1ca',
  dark = '#1d1b29',
  steel = '#a9b0b8',
  wood = '#c08f58',
  red = '#c8202c',
  tau = Math.PI * 2;

/** The bike the player is standing at, or -1. */
export const nearestBike = (displays: Display[]) => (x: number, z: number) => {
  let best = -1,
    dist = 2.7;
  displays.forEach((d, i) => {
    const r = Math.hypot(d.x - x, d.z - z);
    if (r < dist) [best, dist] = [i, r];
  });
  return best;
};

type Spot = { x: number; z: number; w: number; d: number };

/** Everything here is drawn into `m`. `height` is the ceiling. */
export function furniture(m: VillageMesh, height: number) {
  const { box, quad, branch, crown } = m;

  /** A six-sided light under the ceiling. */
  const hexagon = (x: number, z: number, r: number) => {
    for (let i = 0; i < 6; i++) {
      const at = (k: number): V => [x + r * Math.cos((k / 6) * tau), height - 0.44, z + r * Math.sin((k / 6) * tau)];
      const [a, b] = [at(i), at(i + 1)];
      branch(a, b, 0.045, 0.045, '#ffffff');
      branch([a[0], height - 0.4, a[2]], [a[0], height, a[2]], 0.008, 0.008, '#30333b');
    }
  };
  const round = (cx: number, cz: number, r: number, y: number, h: number, c: string) => {
    for (let i = 0; i < 48; i++) {
      const at = (k: number, up: number): V => [cx + r * Math.sin((k / 48) * tau), up, cz + r * Math.cos((k / 48) * tau)];
      quad(at(i, y), at(i + 1, y), at(i + 1, y + h), at(i, y + h), c);
      m.tri([cx, y + h, cz], at(i, y + h), at(i + 1, y + h), c);
    }
  };
  /** A round stage with a lit edge, for a motorbike. */
  const roundStage = (x: number, z: number) => {
    round(x, z, stage, 0, 0.17, dark);
    round(x, z, stage + 0.015, 0.17, 0.03, gold);
    round(x, z, stage - 0.05, 0.2, 0.05, '#3a3d45');
    round(x, z, stage - 0.4, 0.25, 0.008, '#4a4e57');
  };
  /** A low wooden platform, for a bicycle. */
  const platform = (x: number, z: number) => {
    box(x, 0, z, 2.7, 0.15, 1.7, dark);
    for (let i = 0; i < 9; i++) box(x - 1.2 + i * 0.3, 0.15, z, 0.285, 0.05, 1.66, i % 3 ? wood : '#b28350');
    box(x, 0.03, z + 0.86, 2.7, 0.08, 0.02, gold);
  };
  /** Helmets and gloves on shelves against the right wall. */
  function helmetRack(rack: Spot) {
    const helmets = ['#d6483b', '#f4efe6', '#1f7383', '#ffbb44', '#26262e', '#e58aa5'];
    box(rack.x, 0, rack.z, rack.w, 0.1, rack.d, dark);
    box(rack.x + 0.3, 0, rack.z, 0.06, 2.3, rack.d, '#dcd3c0');
    for (let r = 0; r < 4; r++) {
      box(rack.x, 0.42 + r * 0.52, rack.z, rack.w, 0.04, rack.d, wood);
      for (let c = 0; c < 6; c++) {
        const hz = rack.z - 1.4 + c * 0.56,
          y = 0.46 + r * 0.52;
        if (r === 0) {
          box(rack.x, y, hz, 0.4, 0.2, 0.42, ['#d6b27c', '#1f7383', '#c9a36c'][c % 3]);
          box(rack.x - 0.205, y + 0.05, hz, 0.01, 0.1, 0.24, cream);
          continue;
        }
        const color = helmets[(r * 2 + c) % 6];
        crown(rack.x, y + 0.13, hz, 0.17, color);
        box(rack.x - 0.12, y + 0.02, hz, 0.12, 0.09, 0.24, '#1b1d26');
        box(rack.x - 0.17, y + 0.12, hz, 0.06, 0.02, 0.2, color);
      }
    }
  }
  /** Workbench with drawers, a vice, and tools on a board on the wall behind it. */
  function workbench(bench: Spot & { h: number }, back: number) {
    box(bench.x, bench.h - 0.08, bench.z, bench.w, 0.08, bench.d, wood);
    for (const s of [-1, 1]) box(bench.x + s * (bench.w / 2 - 0.4), 0, bench.z, 0.75, bench.h - 0.08, bench.d - 0.06, red);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(bench.x + s * (bench.w / 2 - 0.4), 0.08 + i * 0.19, bench.z + bench.d / 2 - 0.02, 0.62, 0.15, 0.03, '#e04a52'), box(bench.x + s * (bench.w / 2 - 0.4), 0.18 + i * 0.19, bench.z + bench.d / 2, 0.3, 0.02, 0.03, steel);
    box(bench.x, 0.2, bench.z, bench.w - 1.5, 0.05, bench.d - 0.1, '#8b6238');
    for (let i = 0; i < 5; i++) box(bench.x - 1.6 + i * 0.8, 0.25, bench.z, 0.5, 0.3, 0.44, ['#c9a36c', '#1f7383', '#d6b27c', '#8a5a34', '#c9a36c'][i]);
    box(bench.x + 1.6, bench.h, bench.z + 0.1, 0.16, 0.16, 0.3, '#3f6f9e');
    box(bench.x + 1.6, bench.h + 0.16, bench.z + 0.24, 0.22, 0.06, 0.06, steel);
    for (const [i, c] of ['#d6483b', gold, '#2f6f4a'].entries()) {
      branch([bench.x - 0.2 + i * 0.2, bench.h, bench.z - 0.1], [bench.x - 0.2 + i * 0.2, bench.h + 0.22, bench.z - 0.1], 0.06, 0.055, c);
      branch([bench.x - 0.2 + i * 0.2, bench.h + 0.22, bench.z - 0.1], [bench.x - 0.2 + i * 0.2, bench.h + 0.33, bench.z - 0.1], 0.02, 0.008, steel);
    }
    box(bench.x, 1.2, back + 0.14, bench.w, 1.5, 0.05, '#2f3b40');
    for (const s of [0, 1]) box(bench.x, 1.18 + s * 1.5, back + 0.16, bench.w + 0.1, 0.05, 0.08, wood);
    const pegs = back + 0.2;
    for (let i = 0; i < 9; i++) {
      // Spanners, longest first.
      const x = bench.x - 2.7 + i * 0.2,
        long = 0.62 - i * 0.045;
      box(x, 2.5 - long, pegs, 0.035, long, 0.025, steel);
      crown(x, 2.52, pegs, 0.05, steel);
      crown(x, 2.48 - long, pegs, 0.042, steel);
    }
    for (let i = 0; i < 6; i++) {
      const x = bench.x - 0.6 + i * 0.17;
      box(x, 2.28, pegs, 0.05, 0.22, 0.05, [red, gold, '#2f6f4a', '#2e62a8', red, gold][i]);
      box(x, 1.98 + i * 0.03, pegs, 0.014, 0.3 - i * 0.03, 0.014, steel);
    }
    box(bench.x + 0.9, 1.95, pegs, 0.05, 0.5, 0.04, wood);
    box(bench.x + 0.9, 2.4, pegs, 0.24, 0.1, 0.08, '#3a3d45');
    hoop(bench.x + 1.7, 2.0, pegs, 0.32, 0.018, steel, 'z');
    for (let i = 0; i < 10; i++) branch([bench.x + 1.7, 2.0, pegs], [bench.x + 1.7 + 0.31 * Math.cos((i / 10) * tau), 2.0 + 0.31 * Math.sin((i / 10) * tau), pegs], 0.006, 0.006, steel);
    for (const [i, r] of [0.13, 0.1, 0.075].entries()) hoop(bench.x + 2.45, 2.42 - i * 0.32, pegs, r, 0.022, '#c9a24a', 'z');
    for (let i = 0; i < 3; i++) hoop(bench.x - 2.4 + i * 0.75, 1.42, pegs, 0.13, 0.016, dark, 'z');
  }
  /** A repair stand holding a bare frame. */
  function repairStand(sx: number, sz: number, color: string) {
    for (const a of [0.5, 2.6, 4.7]) branch([sx, 0.12, sz], [sx + 0.55 * Math.cos(a), 0.02, sz + 0.55 * Math.sin(a)], 0.03, 0.022, dark);
    branch([sx, 0.1, sz], [sx, 1.5, sz], 0.035, 0.03, gold);
    branch([sx, 1.48, sz], [sx + 0.22, 1.5, sz], 0.045, 0.05, dark);
    const f = (x: number, y: number): V => [sx + 0.3 + x, 1.02 + y, sz];
    const frame = (a: V, b: V, r = 0.022) => branch(a, b, r, r, color);
    frame(f(0, 0), f(-0.1, 0.52));
    frame(f(-0.09, 0.46), f(0.46, 0.5));
    frame(f(0, 0), f(0.48, 0.42), 0.026);
    frame(f(0.5, 0.36), f(0.44, 0.56), 0.028);
    for (const s of [-0.05, 0.05]) {
      branch([sx + 0.3, 1.02, sz + s * 0.5], [sx - 0.22, 0.96, sz + s], 0.013, 0.011, color);
      branch([sx + 0.21, 1.48, sz + s * 0.4], [sx - 0.22, 0.96, sz + s], 0.011, 0.01, color);
    }
  }
  /** A small price card on a post in front of a bike. */
  function card(x: number, z: number, color: string) {
    branch([x, 0.1, z], [x, 0.62, z], 0.014, 0.014, steel);
    box(x, 0.6, z, 0.34, 0.24, 0.025, dark);
    box(x, 0.62, z + 0.014, 0.31, 0.2, 0.012, cream);
    box(x, 0.77, z + 0.022, 0.31, 0.05, 0.008, color);
    for (let i = 0; i < 2; i++) box(x - 0.03 * i, 0.71 - i * 0.05, z + 0.022, 0.22 - i * 0.06, 0.018, 0.006, '#3a3d45');
  }
  /** A tyre hanging flat against a wall (facing z) or lying down (facing y). */
  function hoop(x: number, y: number, z: number, r: number, thick: number, color: string, facing: 'y' | 'z') {
    const at = (i: number): V => {
      const [u, v] = [r * Math.cos((i / 18) * tau), r * Math.sin((i / 18) * tau)];
      return facing === 'z' ? [x + u, y + v, z] : [x + u, y, z + v];
    };
    for (let i = 0; i < 18; i++) branch(at(i), at(i + 1), thick, thick, color);
  }
  /** The motorbike maker's badge: a rhino's head made of flat shapes. */
  function rhino(x: number, y: number, z: number) {
    const shape = (points: [number, number][], color: string, off = 0) => {
      for (let i = 1; i < points.length - 1; i++) m.tri(...([points[0], points[i], points[i + 1]].map(([u, v]) => [x - off, y + v, z + u] as V) as [V, V, V]), color);
    };
    shape([[-0.62, -0.42], [0.1, -0.5], [0.42, -0.36], [0.5, -0.05], [0.28, 0.16], [-0.1, 0.42], [-0.62, 0.46]], cream);
    shape([[0.36, 0.06], [0.52, -0.1], [0.74, 0.5]], gold, 0.004);
    shape([[0.12, 0.24], [0.28, 0.12], [0.34, 0.42]], gold, 0.004);
    shape([[-0.3, 0.38], [-0.12, 0.4], [-0.28, 0.72], [-0.4, 0.62]], cream);
    shape([[-0.02, 0.08], [0.06, 0.13], [0.09, 0.05], [0.02, 0.02]], '#8f1a24', 0.004);
    shape([[0.3, -0.2], [0.44, -0.16], [0.42, -0.24]], '#8f1a24', 0.004);
  }
  return { card, hoop, hexagon, round, roundStage, platform, helmetRack, workbench, repairStand, rhino };
}
