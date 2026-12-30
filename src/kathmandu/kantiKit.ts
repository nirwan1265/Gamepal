// Small pieces shared by the Kanti Path buildings: balustrades, columns, pediments,
// iron grilles, railings, palms, old trees and prayer flags.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';

export const stone = '#e9e3d8',
  shade = '#d8cfbf';
const signs = [-1, 1];

export function balustrade(m: VillageMesh, x0: number, x1: number, y: number, z: number, h = 0.95, colour = stone) {
  m.box((x0 + x1) / 2, y, z, x1 - x0, 0.12, 0.34, colour);
  m.box((x0 + x1) / 2, y + h - 0.12, z, x1 - x0 + 0.1, 0.14, 0.4, colour);
  for (let x = x0 + 0.18; x < x1 - 0.1; x += 0.3) {
    m.box(x, y + 0.12, z, 0.12, h - 0.24, 0.12, colour);
    m.box(x, y + 0.36, z, 0.18, 0.18, 0.18, shade);
  }
}
export function column(m: VillageMesh, x: number, y0: number, y1: number, z: number, r = 0.32, colour = stone) {
  m.box(x, y0, z, r * 2.8, 0.32, r * 2.8, shade);
  m.branch([x, y0 + 0.32, z], [x, y1 - 0.36, z], r, r * 0.88, colour);
  m.box(x, y1 - 0.36, z, r * 2.5, 0.18, r * 2.5, shade);
  m.box(x, y1 - 0.18, z, r * 3, 0.18, r * 3, colour);
}
/** A pediment facing +Z with its cornice and roof slopes. */
export function pediment(m: VillageMesh, x: number, y: number, z: number, w: number, h: number, depth: number, colour = stone) {
  m.box(x, y - 0.3, z - depth / 2, w + 0.5, 0.3, depth + 0.4, shade);
  m.tri([x - w / 2, y, z + 0.18], [x + w / 2, y, z + 0.18], [x, y + h, z + 0.18], colour);
  for (const s of signs)
    m.quad([x + (s * w) / 2 + s * 0.25, y, z + 0.3], [x, y + h + 0.2, z + 0.3], [x, y + h + 0.2, z - depth], [x + (s * w) / 2 + s * 0.25, y, z - depth], shade);
  m.crown(x, y + h * 0.4, z + 0.25, h * 0.2, '#cdbfa8');
}
/** Arched iron grille between two pillars, facing +Z. */
export function archedGrille(m: VillageMesh, x0: number, x1: number, y: number, h: number, z: number, colour = '#262c2d') {
  const w = x1 - x0,
    mid = (x0 + x1) / 2;
  for (let x = x0 + 0.12; x < x1; x += 0.16) {
    const t = (x - mid) / (w / 2);
    m.box(x, y, z, 0.03, h * (0.78 + 0.22 * Math.sqrt(Math.max(0, 1 - t * t))), 0.03, colour);
  }
  m.box(mid, y + 0.2, z, w, 0.05, 0.05, colour);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI,
      b = ((i + 1) / 12) * Math.PI;
    m.branch([mid - (w / 2) * Math.cos(a), y + h * 0.78 + h * 0.22 * Math.sin(a), z], [mid - (w / 2) * Math.cos(b), y + h * 0.78 + h * 0.22 * Math.sin(b), z], 0.03, 0.03, colour);
  }
}
/** A palm with a ringed trunk and drooping fronds. */
export function palm(m: VillageMesh, x: number, y: number, z: number, h: number, lean = 0.4) {
  const top: V = [x + lean, y + h, z];
  m.branch([x, y, z], top, 0.17, 0.13, '#7b6a52');
  for (let k = 1; k < 7; k++) m.box(x + (lean * k) / 7, y + (h * k) / 7, z, 0.36, 0.06, 0.36, '#6a5a45');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const tip: V = [top[0] + 2.1 * Math.cos(a), top[1] - 0.9, top[2] + 2.1 * Math.sin(a)];
    const side: V = [-Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32];
    const mid: V = [top[0] + 1.2 * Math.cos(a), top[1] + 0.35, top[2] + 1.2 * Math.sin(a)];
    const col = i % 2 ? '#4c8a3a' : '#3d7533';
    m.tri(top, [mid[0] + side[0], mid[1], mid[2] + side[2]], mid, col);
    m.tri(top, mid, [mid[0] - side[0], mid[1], mid[2] - side[2]], col);
    m.tri([mid[0] + side[0], mid[1], mid[2] + side[2]], tip, mid, col);
    m.tri(mid, tip, [mid[0] - side[0], mid[1], mid[2] - side[2]], col);
  }
}
/** A broad old shade tree with spreading limbs. */
export function bigTree(m: VillageMesh, x: number, y: number, z: number, scale = 1) {
  const bark = '#5d4a3b',
    leaves = ['#2f5a2f', '#3e6c35', '#4f7d3c', '#2b4b2c'];
  m.branch([x, y, z], [x, y + 4.5 * scale, z], 0.75 * scale, 0.55 * scale, bark);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3,
      r = (3.2 + (i % 2)) * scale;
    const end: V = [x + r * Math.cos(a), y + (7.5 + (i % 3)) * scale, z + r * Math.sin(a)];
    m.branch([x, y + 4.2 * scale, z], end, 0.34 * scale, 0.14 * scale, bark);
    m.crown(end[0], end[1] + 1 * scale, end[2], (2.4 + (i % 3) * 0.4) * scale, leaves[i % 4]);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.79;
    m.crown(x + 2.4 * scale * Math.cos(a), y + (10 + (i % 3) * 0.6) * scale, z + 2.4 * scale * Math.sin(a), 2.6 * scale, leaves[(i + 1) % 4]);
  }
  m.crown(x, y + 11.8 * scale, z, 2.8 * scale, leaves[2]);
}
/** Strings of prayer flags between two points, sagging in the middle. */
export function prayerFlags(m: VillageMesh, a: V, b: V, sag: number, count: number) {
  const colours = ['#2c5fb8', '#f4f1e6', '#c8282c', '#2f8f4e', '#e8c23a'];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = a[0] + (b[0] - a[0]) * t,
      z = a[2] + (b[2] - a[2]) * t,
      y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t);
    const dx = (b[0] - a[0]) / count,
      dz = (b[2] - a[2]) / count;
    m.quad([x - dx * 0.4, y, z - dz * 0.4], [x + dx * 0.4, y, z + dz * 0.4], [x + dx * 0.4, y - 0.42, z + dz * 0.4], [x - dx * 0.4, y - 0.42, z - dz * 0.4], colours[i % 5]);
  }
  for (let i = 0; i < 8; i++) {
    const t0 = i / 8,
      t1 = (i + 1) / 8;
    const p = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) + 0.02, a[2] + (b[2] - a[2]) * t];
    m.branch(p(t0), p(t1), 0.012, 0.012, '#3a3a3a');
  }
}

/** A concrete parapet pierced with rows of slots, as on the terraces around Mahankal. */
export function slottedParapet(m: VillageMesh, x0: number, x1: number, y: number, z: number, h: number, colour: string) {
  const w = x1 - x0,
    mid = (x0 + x1) / 2,
    n = Math.max(1, Math.round(w / 1.55)),
    bay = w / n;
  m.box(mid, y, z, w, h * 0.2, 0.2, colour);
  m.box(mid, y + h * 0.47, z, w, h * 0.12, 0.18, colour);
  m.box(mid, y + h * 0.84, z, w + 0.1, h * 0.16, 0.3, colour);
  for (let i = 0; i <= n; i++) m.box(x0 + i * bay, y, z, 0.26, h, 0.26, colour);
  for (let i = 0; i < n; i++) m.box(x0 + (i + 0.5) * bay, y + h * 0.2, z, 0.12, h * 0.64, 0.16, colour);
}
/** An old street tree: a leaning, forking trunk under a broad irregular canopy. `lean`
 * pushes the canopy toward +z, over the road. */
export function streetTree(seed: number, height = 10, spread = 4.2, lean = 0.8) {
  return () => {
    const m = villageMesh(true);
    const r = (i: number) => Math.abs(Math.sin(seed * 12.99 + i * 78.23) * 4375.85) % 1;
    const bark = ['#5c4a3d', '#6b5a4a', '#4f4036'][seed % 3];
    const leaves = [
      ['#2f5630', '#3f6f36', '#588842', '#6d9b4c'],
      ['#2a4c2e', '#3a6536', '#4d7a3d', '#719447'],
      ['#355a2d', '#4b7534', '#668f41', '#84a650'],
    ][seed % 3];
    const fork: V = [0.35 * (r(1) - 0.5), height * 0.34, lean * 0.3];
    m.branch([0, -0.4, 0], [0, 0.5, 0], 0.42, 0.3, bark);
    m.branch([0, 0.4, 0], fork, 0.3, 0.24, bark);
    for (let i = 0; i < 4; i++) m.branch([0, 0.45, 0], [0.62 * Math.cos(i * 1.6 + seed), -0.1, 0.62 * Math.sin(i * 1.6 + seed)], 0.14, 0.05, bark);
    const limbs = 6;
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * Math.PI * 2 + r(i + 4),
        d = spread * (0.5 + 0.3 * r(i + 11));
      const elbow: V = [fork[0] + d * 0.45 * Math.cos(a), height * (0.5 + 0.08 * r(i)), fork[2] + d * 0.45 * Math.sin(a) + lean * 0.2];
      const tip: V = [d * Math.cos(a), height * (0.66 + 0.2 * r(i + 20)), d * Math.sin(a) + lean];
      m.branch(fork, elbow, 0.17, 0.11, bark);
      m.branch(elbow, tip, 0.1, 0.045, bark);
      m.crown(tip[0], tip[1] + 0.2, tip[2], spread * (0.3 + 0.08 * r(i + 30)), leaves[i % 2]);
      // Smaller clumps break up the outline.
      for (let k = 0; k < 4; k++) {
        const b = k * 1.7 + i + r(k + i),
          q = spread * 0.3;
        m.crown(tip[0] + q * Math.cos(b), tip[1] + 0.35 + spread * 0.12 * Math.sin(k * 2.1 + i), tip[2] + q * Math.sin(b), spread * (0.15 + 0.06 * r(i * 5 + k)), leaves[(i + k) % 4]);
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + r(40);
      m.crown(spread * 0.32 * Math.cos(a), height * (0.88 + 0.07 * r(i + 50)), spread * 0.32 * Math.sin(a) + lean, spread * 0.27, leaves[1 + (i % 3)]);
    }
    m.crown(0, height * 0.98, lean, spread * 0.26, leaves[3]);
    return m.vertices();
  };
}
