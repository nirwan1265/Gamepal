// Building blocks for the farm's models: roofs, awnings, signs, barrels, pots and wheels.
// Every model is centred on 0, 0 with its front toward +z, in metres.
import { label } from '../kathmandu/pasal';
import { letters } from '../kathmandu/shops';
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';

export { villageMesh, type V, type VillageMesh };
const tau = Math.PI * 2;
export const wood = '#8a5230',
  darkWood = '#5b3320',
  paleWood = '#c98f55',
  cream = '#fff1d3',
  stone = '#a9a294',
  darkStone = '#857d72',
  brick = '#a9492f',
  tin = '#7f8b96',
  gold = '#ffc647',
  straw = '#e8b84a';

/** Draw part of a model somewhere else: moved, turned and scaled. */
export function at(m: VillageMesh, x: number, y: number, z: number, yaw = 0, scale = 1): VillageMesh {
  const c = Math.cos(yaw) * scale,
    s = Math.sin(yaw) * scale;
  const go = ([a, b, d]: V): V => [x + a * c + d * s, y + b * scale, z - a * s + d * c];
  const tri: VillageMesh['tri'] = (a, b, d, color) => m.tri(go(a), go(b), go(d), color);
  const quad: VillageMesh['quad'] = (a, b, d, e, color) => m.quad(go(a), go(b), go(d), go(e), color);
  return {
    ...m,
    tri,
    quad,
    box(px, py, pz, w, h, d, color, top = color) {
      const [l, r, n, f, t] = [px - w / 2, px + w / 2, pz + d / 2, pz - d / 2, py + h];
      quad([l, py, n], [r, py, n], [r, t, n], [l, t, n], color);
      quad([r, py, f], [l, py, f], [l, t, f], [r, t, f], color);
      quad([l, py, f], [l, py, n], [l, t, n], [l, t, f], color);
      quad([r, py, n], [r, py, f], [r, t, f], [r, t, n], color);
      quad([l, t, n], [r, t, n], [r, t, f], [l, t, f], top);
    },
    branch: (a, b, r, q, color) => m.branch(go(a), go(b), r * scale, q * scale, color),
    crown(px, py, pz, r, color) {
      const [u, v, w] = go([px, py, pz]);
      m.crown(u, v, w, r * scale, color);
    },
  };
}
/** An upright round shape: `rings` are [height, radius], from the bottom up. Flat ends are closed. */
export function turned(m: VillageMesh, x: number, z: number, rings: [number, number][], color: string | ((side: number, ring: number) => string), sides = 12) {
  const pick = typeof color === 'string' ? () => color : color;
  const pt = (i: number, [y, r]: [number, number]): V => [x + r * Math.sin((i * tau) / sides), y, z + r * Math.cos((i * tau) / sides)];
  for (let k = 1; k < rings.length; k++)
    for (let i = 0; i < sides; i++) {
      const [a, b] = [rings[k - 1], rings[k]];
      if (a[1] > 0.001) m.tri(pt(i, a), pt(i + 1, a), pt(i, b), pick(i, k - 1));
      if (b[1] > 0.001) m.tri(pt(i + 1, a), pt(i + 1, b), pt(i, b), pick(i, k - 1));
      else m.tri(pt(i, a), pt(i + 1, a), [x, b[0], z], pick(i, k - 1));
    }
  const top = rings[rings.length - 1];
  if (top[1] > 0.001) for (let i = 0; i < sides; i++) m.tri(pt(i, top), pt(i + 1, top), [x, top[0], z], pick(i, rings.length - 1));
}
/** A ring lying on its side, facing +z: wheels and tyres. */
export function hoop(m: VillageMesh, x: number, y: number, z: number, r: number, thick: number, depth: number, color: string, sides = 14) {
  for (let i = 0; i < sides; i++) {
    const pt = (k: number, q: number, d: number): V => [x + q * Math.cos((k * tau) / sides), y + q * Math.sin((k * tau) / sides), z + d];
    const inner = r - thick;
    m.quad(pt(i, inner, depth / 2), pt(i, r, depth / 2), pt(i + 1, r, depth / 2), pt(i + 1, inner, depth / 2), color);
    m.quad(pt(i + 1, inner, -depth / 2), pt(i + 1, r, -depth / 2), pt(i, r, -depth / 2), pt(i, inner, -depth / 2), color);
    m.quad(pt(i, r, depth / 2), pt(i, r, -depth / 2), pt(i + 1, r, -depth / 2), pt(i + 1, r, depth / 2), color);
    m.quad(pt(i + 1, inner, depth / 2), pt(i + 1, inner, -depth / 2), pt(i, inner, -depth / 2), pt(i, inner, depth / 2), color);
  }
}
/** A roof with its ridge along x. `bands` colours go up the slope, like rows of tiles. */
export function gable(m: VillageMesh, x: number, y: number, z: number, w: number, d: number, rise: number, bands: string[], wall?: string) {
  for (const s of [-1, 1]) {
    const n = bands.length;
    for (let i = 0; i < n; i++) {
      const p = (k: number, u: number): V => [x + (u * w) / 2, y + (rise * k) / n, z + (s * d * (1 - k / n)) / 2];
      if (s > 0) m.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), bands[i]);
      else m.quad(p(i, 1), p(i, -1), p(i + 1, -1), p(i + 1, 1), bands[i]);
    }
    m.box(x, y - 0.07, z + (s * d) / 2, w, 0.09, 0.09, darkWood);
    if (wall)
      if (s > 0) m.tri([x + w / 2 - 0.18, y, z + d / 2 - 0.12], [x + w / 2 - 0.18, y, z - d / 2 + 0.12], [x + w / 2 - 0.18, y + rise * 0.95, z], wall);
      else m.tri([x - w / 2 + 0.18, y, z - d / 2 + 0.12], [x - w / 2 + 0.18, y, z + d / 2 - 0.12], [x - w / 2 + 0.18, y + rise * 0.95, z], wall);
  }
  m.box(x, y + rise - 0.03, z, w + 0.06, 0.1, 0.14, bands[0]);
}
/** A four-sided roof rising to a smaller top, or to a point. */
export function hip(m: VillageMesh, x: number, y: number, z: number, w: number, d: number, rise: number, bands: string[], top = 0) {
  const n = bands.length;
  const corner = (k: number, sx: number, sz: number): V => {
    const f = 1 - (k / n) * (1 - top);
    return [x + (sx * w * f) / 2, y + (rise * k) / n, z + (sz * d * f) / 2];
  };
  const sides = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]];
  for (let k = 0; k < n; k++)
    for (const [ax, az, bx, bz] of sides) {
      const [a, b, c, e] = [corner(k, ax, az), corner(k, bx, bz), corner(k + 1, bx, bz), corner(k + 1, ax, az)];
      m.tri(a, b, c, bands[k]);
      if (k < n - 1 || top > 0) m.tri(a, c, e, bands[k]);
    }
  if (top > 0) m.quad(corner(n, -1, 1), corner(n, 1, 1), corner(n, 1, -1), corner(n, -1, -1), bands[n - 1]);
  for (const [ax, az, bx, bz] of sides) {
    const [a, b] = [corner(0, ax, az), corner(0, bx, bz)];
    m.quad([a[0], a[1] - 0.1, a[2]], [b[0], b[1] - 0.1, b[2]], b, a, darkWood);
  }
}
/** A striped cloth awning sloping down toward +z, with a scalloped edge. */
export function awning(m: VillageMesh, x: number, y: number, z: number, w: number, depth: number, drop: number, colors: [string, string]) {
  const n = Math.max(4, Math.round(w / 0.36));
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + (i * w) / n,
      b = a + w / n,
      c = colors[i % 2];
    m.quad([a, y - drop, z + depth], [b, y - drop, z + depth], [b, y, z], [a, y, z], c);
    m.tri([a, y - drop, z + depth], [(a + b) / 2, y - drop - 0.2, z + depth + 0.01], [b, y - drop, z + depth], c);
    m.quad([a, y - drop - 0.02, z + depth], [a, y - 0.02, z], [b, y - 0.02, z], [b, y - drop - 0.02, z + depth], '#c9b79a');
  }
}
/** A painted board with the Nepali name over the English one. */
export function sign(m: VillageMesh, np: string, en: string, x: number, y: number, z: number, w: number, board: string, ink = cream) {
  const h = 0.62;
  m.box(x, y, z, w, h, 0.09, board);
  m.box(x, y - 0.05, z, w + 0.1, 0.06, 0.13, gold);
  m.box(x, y + h - 0.01, z, w + 0.1, 0.06, 0.13, gold);
  const front = z + 0.05;
  label(at(m, x, 0, 0), np, 0, y + 0.3, front, Math.min(0.3, (w - 0.2) / (np.length * 0.62 + 0.6)), ink);
  letters(m, en.toUpperCase(), y + 0.08, front, Math.min(0.15, (w - 0.2) / en.length), ink, x);
}
export function windowPane(m: VillageMesh, x: number, y: number, z: number, w: number, h: number, frame = darkWood, glass = '#56707f') {
  m.box(x, y, z, w, h, 0.06, frame);
  m.box(x, y + 0.06, z + 0.02, w - 0.12, h - 0.12, 0.05, glass);
  m.box(x, y + 0.06, z + 0.035, 0.045, h - 0.12, 0.05, frame);
  m.box(x, y + h / 2 - 0.02, z + 0.035, w - 0.12, 0.045, 0.05, frame);
  m.box(x, y - 0.05, z + 0.03, w + 0.12, 0.06, 0.14, frame);
}
export function door(m: VillageMesh, x: number, z: number, w: number, h: number, color = '#7c3a24', frame = darkWood) {
  m.box(x, 0, z, w + 0.18, h + 0.1, 0.07, frame);
  m.box(x, 0, z + 0.03, w, h, 0.06, color);
  for (const s of [-1, 1]) m.box(x + (s * w) / 4, 0.12, z + 0.055, w / 2 - 0.12, h - 0.3, 0.05, frame);
  m.crown(x + w * 0.07, h * 0.48, z + 0.1, 0.045, gold);
}
export function barrel(m: VillageMesh, x: number, z: number, r = 0.26, h = 0.62, y = 0, inside = '#4b2c1c') {
  turned(m, x, z, [[y, r * 0.84], [y + h * 0.5, r], [y + h, r * 0.84]], (i) => (i % 2 ? '#a0673a' : wood), 10);
  for (const k of [0.16, 0.78]) turned(m, x, z, [[y + h * k, r * 0.955], [y + h * k + 0.05, r * 0.975]], '#5d6066', 10);
  turned(m, x, z, [[y + h + 0.004, r * 0.74], [y + h + 0.006, r * 0.72]], inside, 10);
}
export function sack(m: VillageMesh, x: number, z: number, color = '#d9bd8a', size = 1, y = 0, fill?: string) {
  turned(m, x, z, [[y, 0.17 * size], [y + 0.12 * size, 0.23 * size], [y + 0.34 * size, 0.2 * size], [y + 0.44 * size, 0.11 * size], [y + 0.52 * size, 0.15 * size]], color, 8);
  if (fill) turned(m, x, z, [[y + 0.52 * size, 0.14 * size], [y + 0.58 * size, 0.05 * size]], fill, 8);
}
export function pot(m: VillageMesh, x: number, y: number, z: number, r: number, color: string, inside?: string) {
  turned(m, x, z, [[y, r * 0.6], [y + r * 0.3, r * 0.98], [y + r * 0.85, r], [y + r * 1.1, r * 0.82], [y + r * 1.2, r * 0.92]], color, 10);
  if (inside) turned(m, x, z, [[y + r * 1.205, r * 0.8], [y + r * 1.24, r * 0.5]], inside, 10);
}
export function crate(m: VillageMesh, x: number, y: number, z: number, w = 0.62, h = 0.36, d = 0.46, heap?: string) {
  m.box(x, y, z, w, h, d, '#6d4025');
  for (let i = 0; i < 2; i++) m.box(x, y + 0.03 + i * h * 0.5, z, w + 0.05, h * 0.36, d + 0.05, paleWood);
  if (heap) for (let i = 0; i < 6; i++) m.crown(x + ((i % 3) - 1) * w * 0.27, y + h + 0.03, z + (i < 3 ? -1 : 1) * d * 0.2, Math.min(w, d) * 0.24, heap);
}
/** A counter with a plank front and a pale top. */
export function counter(m: VillageMesh, x: number, z: number, w: number, d: number, color: string, h = 0.95) {
  m.box(x, 0, z, w, h, d, color);
  for (let i = 0; i < Math.round(w / 0.3); i++) m.box(x - w / 2 + 0.15 + i * 0.3, 0.08, z + d / 2, 0.025, h - 0.16, 0.03, darkWood);
  m.box(x, h, z, w + 0.14, 0.08, d + 0.14, paleWood, '#e2b57c');
}
export function posts(m: VillageMesh, w: number, d: number, h: number, color = wood, thick = 0.13) {
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) m.box(x, 0, z, thick, h, thick, color);
}
/** A flat base under a building, with a stone edge. */
export function base(m: VillageMesh, w: number, d: number, h = 0.12, color = '#c9b899') {
  m.box(0, 0, 0, w, h, d, darkStone, color);
}
export function bush(m: VillageMesh, x: number, z: number, r: number, flower?: string) {
  for (let i = 0; i < 4; i++) m.crown(x + r * 0.5 * Math.cos(i * 2.2), r * (0.5 + 0.18 * (i % 2)), z + r * 0.5 * Math.sin(i * 2.2), r * 0.72, i % 2 ? '#5a9434' : '#437a2c');
  if (flower) for (let i = 0; i < 6; i++) m.crown(x + r * 0.9 * Math.cos(i * 1.7), r * (0.75 + 0.12 * (i % 3)), z + r * 0.9 * Math.sin(i * 1.7), r * 0.17, flower);
}
/** Steam or smoke, as pale puffs. */
export function puff(m: VillageMesh, x: number, y: number, z: number, size = 1) {
  for (let i = 0; i < 3; i++) m.crown(x + 0.05 * Math.sin(i * 2) * size, y + i * 0.17 * size, z, (0.07 + i * 0.022) * size, '#f7f5ef');
}
/** The same mesh, but small crowns are drawn with 8 faces instead of 20. For things drawn many times. */
export function light(m: VillageMesh, small = 0.1): VillageMesh {
  return {
    ...m,
    crown(x, y, z, r, color) {
      if (r > small) return m.crown(x, y, z, r, color);
      const p: V[] = [[x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r]];
      for (let i = 0; i < 4; i++) {
        m.tri(p[(i + 1) % 4], p[i], [x, y + r, z], color);
        m.tri(p[i], p[(i + 1) % 4], [x, y - r, z], color);
      }
    },
  };
}
