// Pangra Cycles from the street: a teal workshop with open display bays on both sides, a yellow
// awning and a bicycle sign on the roof. The bikes in the bays are the real models; the village
// renderer draws them from `windowBikes`. Inside is src/pasal/pangra.ts.
import type { Vehicle } from '../vehicles/garage';
import { letters } from '../pasal/room';
import { places, storeHalf } from './life';
import type { VillageMesh, V } from './mesh';

const teal = '#145765',
  light = '#1f7383',
  gold = '#ffbb44',
  cream = '#fff1ca',
  dark = '#1d1b29',
  steel = '#8d959e',
  tau = Math.PI * 2;
const { x, z } = places['Pangra Cycles'],
  half = storeHalf['Pangra Cycles'];
const bay = { x: 2.86, w: 3.2, floor: 0.24 };

/** Seen from the lane (side -1) and from the terrace path (side 1). */
export const windowBikes: { bike: Vehicle; x: number; y: number; z: number; yaw: number }[] = [
  { bike: 'rani', x: x + bay.x, y: bay.floor, z: z - 1.02, yaw: -Math.PI / 2 - 0.2 },
  { bike: 'gaida', x: x - bay.x, y: bay.floor, z: z - 1.02, yaw: -Math.PI / 2 - 0.2 },
  { bike: 'hawa', x: x - bay.x, y: bay.floor, z: z + 1.02, yaw: Math.PI / 2 - 0.2 },
  { bike: 'gaida', x: x + bay.x, y: bay.floor, z: z + 1.02, yaw: Math.PI / 2 - 0.2 },
];

export function pangraFront(m: VillageMesh) {
  const { box, branch, quad, crown } = m;
  // Base, the wall down the middle and the two ends.
  box(x, 0, z, half * 2, 0.2, 3.2, '#8c8276');
  box(x, 0.2, z, half * 2, 2.7, 0.5, teal);
  for (const s of [-1, 1]) {
    box(x + s * (half - 0.12), 0.2, z, 0.24, 2.7, 3.2, teal);
    for (let i = 0; i < 7; i++) box(x + s * (half + 0.005), 0.35 + i * 0.36, z, 0.03, 0.04, 3.1, light);
    // Tyres and a rim hung on the end walls.
    for (const [dz, y, r, c] of [[-0.8, 1.75, 0.36, dark], [0.05, 1.75, 0.36, dark], [0.85, 1.75, 0.36, '#b98149'], [-0.38, 1.02, 0.3, dark], [0.45, 1.02, 0.3, steel]] as const)
      hoop(x + s * (half + 0.06), y, z + dz, r, 0.045, c);
  }

  for (const side of [-1, 1]) {
    const front = z + side * 1.6;
    // Doorway between two posts, with a mat.
    box(x, 0.2, z + side * 0.55, 1.9, 2.5, 0.6, '#0f434f');
    box(x, 0.02, front + side * 0.55, 1.5, 0.04, 0.9, '#5a4636');
    for (const s of [-1, 1]) {
      box(x + s * 0.42, 0.2, front - side * 0.02, 0.8, 2.3, 0.08, '#f2b33d');
      box(x + s * 0.42, 1.05, front + side * 0.035, 0.6, 1.25, 0.04, '#2c4a55');
      box(x + s * 0.42, 0.36, front + side * 0.035, 0.6, 0.5, 0.03, '#e39c22');
      box(x + s * 0.09, 1.1, front + side * 0.08, 0.04, 0.4, 0.06, steel);
      box(x + s * 1.02, 0.2, z + side * 1.05, 0.3, 2.7, 1.14, teal);
      box(x + s * 1.02, 0.2, front + side * 0.01, 0.34, 2.7, 0.08, gold);
      box(x + s * (half - 0.12), 0.2, front + side * 0.01, 0.28, 2.7, 0.08, gold);
    }
    box(x, 2.5, front, 1.8, 0.4, 0.1, teal);
    for (const s of [-1, 1]) {
      const cx = x + s * bay.x;
      // A bay: pale back wall with a painted pinwheel, wooden floor, steel sill, lamps above.
      box(cx, 0.2, z + side * 0.27, bay.w, 2.7, 0.06, '#efe6d2');
      box(cx, 0.2, z + side * 0.94, bay.w, bay.floor - 0.2, 1.3, '#b98c59');
      for (let i = 0; i < 9; i++) box(cx - bay.w / 2 + 0.2 + i * 0.35, bay.floor, z + side * 0.94, 0.012, 0.004, 1.3, '#8f6a41');
      box(cx, 0.2, front, bay.w, 0.16, 0.08, steel);
      box(cx, 2.55, z + side * 0.94, bay.w, 0.06, 1.3, '#d9cdb4');
      for (const k of [-1, 1]) box(cx + k * 0.8, 2.5, z + side * 0.9, 0.5, 0.05, 0.16, '#fff4bf');
      const wall = z + side * 0.305;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau,
          b = a + tau / 14;
        const at = (r: number, t: number): V => [cx + r * Math.cos(t), 1.55 + r * Math.sin(t), wall];
        quad(at(0.05, a), at(0.62, a), at(0.52, b), at(0.05, b), ['#d6483b', '#ffbb44', '#1f7383', '#f08a35'][i % 4]);
      }
      // Pots by the posts.
      box(x + s * 1.02, 0, front + side * 0.32, 0.34, 0.3, 0.34, '#b4613c');
      crown(x + s * 1.02, 0.52, front + side * 0.32, 0.27, '#497c43');
      crown(x + s * 0.96, 0.68, front + side * 0.36, 0.15, '#6fa04a');
    }
    // Striped awning with a scalloped edge.
    const n = 18,
      w = (half * 2 + 0.3) / n;
    for (let i = 0; i < n; i++) {
      const u = x - half - 0.15 + i * w,
        c = i % 2 ? cream : '#f2a93a';
      quad([u, 2.98, front], [u + w, 2.98, front], [u + w, 2.62, front + side * 1.0], [u, 2.62, front + side * 1.0], c);
      box(u + w / 2, 2.47, front + side * 0.99, w, 0.16, 0.035, c);
    }
    // Signboard. Letters are written for a reader on this side.
    box(x, 3.0, front + side * 0.06, 5.6, 0.86, 0.1, gold);
    box(x, 3.05, front + side * 0.1, 5.44, 0.76, 0.08, '#0f434f');
    const facing: VillageMesh = side > 0 ? m : { ...m, box: (bx, ...rest) => box(2 * x - bx, ...rest) };
    letters(facing, 'PANGRA', x - 0.98, 3.2, front + side * 0.15, 0.066, '#ffd98a');
    letters(facing, 'CYCLES', x + 1.62, 3.26, front + side * 0.15, 0.046, cream);
  }

  // Fascia and a ribbed tin roof.
  box(x, 2.9, z, half * 2 + 0.1, 1.0, 3.2, teal);
  box(x, 3.9, z, half * 2 + 0.5, 0.12, 3.9, '#c9ced4');
  for (let i = 0; i < 26; i++) box(x - half - 0.1 + i * ((half * 2 + 0.2) / 25), 4.02, z, 0.08, 0.05, 3.9, '#a9b0b8');

  // A bicycle outline on the roof, to find the shop from far away.
  const pt = (dx: number, h: number): V => [x + dx, h + 0.75, z];
  const bar = (a: V, b: V, c = gold) => branch(a, b, 0.045, 0.045, c);
  for (const s of [-1, 1]) {
    const rim = (i: number) => pt(0.86 * s + 0.5 * Math.cos((i * tau) / 20), 3.9 + 0.5 * Math.sin((i * tau) / 20));
    for (let i = 0; i < 20; i++) bar(rim(i), rim(i + 1), cream);
    for (let i = 0; i < 5; i++) branch(rim(i * 2), rim(i * 2 + 10), 0.014, 0.014, cream);
    box(x + s * 0.86, 4.02, z, 0.12, 0.14, 0.3, steel);
  }
  bar(pt(-0.86, 3.9), pt(-0.44, 4.55));
  bar(pt(-0.44, 4.55), pt(0.52, 4.6));
  bar(pt(-0.06, 3.9), pt(-0.52, 4.76));
  bar(pt(-0.06, 3.9), pt(0.55, 4.5));
  bar(pt(-0.86, 3.9), pt(-0.06, 3.9));
  bar(pt(0.86, 3.9), pt(0.48, 4.86));
  bar(pt(0.48, 4.86), pt(0.78, 4.9));
  bar(pt(-0.7, 4.77), pt(-0.34, 4.77), cream);

  // A tyre lying in the plane of the end wall.
  function hoop(hx: number, y: number, hz: number, r: number, thick: number, color: string) {
    const at = (i: number): V => [hx, y + r * Math.sin((i * tau) / 16), hz + r * Math.cos((i * tau) / 16)];
    for (let i = 0; i < 16; i++) branch(at(i), at(i + 1), thick, thick, color);
  }
}
