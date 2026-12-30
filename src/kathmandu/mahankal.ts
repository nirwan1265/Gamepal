// Mahankal temple on Kanti Path, modelled from the owner's photos: a three-roofed
// pagoda in a raised courtyard behind a stained cream wall, an arched gate with golden
// lions, twin red-railed flights of steps, a house with a big carved window on each
// side, and shops at both ends. Layout is in kantiPath.ts (`temple`).
//
// Every builder except the pagoda uses the temple's local frame: x along the road,
// +z toward it, wall at z = 0. The pagoda is built around its own centre.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { arch, facade, faces, relief, turn } from './chaityas';
import { flightEnd, mahankalSite, temple, wallShrines } from './kantiPath';
import { prayerFlags, slottedParapet } from './kantiKit';
import { shopfront, type Put } from './newRoadStreet';
import { label } from './pasal';
import { column, dark, doorway, edge, finial, gilt, niche, signs, wood } from './templeCarving';

const cream = '#e6ddce',
  creamShade = '#cfc4b2',
  stain = '#a89b8a',
  brick = '#a3432f',
  crimson = '#a82a24',
  iron = '#24423a',
  ironLight = '#35604f',
  gold = '#eab04e',
  bright = '#ffd978',
  slab = '#8d8279',
  soot = '#1b171b';
const pavement = 0.14;
const court = pavement + temple.floor;
const wallTop = pavement + 2.5;

// ---------------------------------------------------------------------------
// The pagoda.
type Roof = {
  y: number; // height of the eaves
  half: number;
  top: number; // half width where the roof meets the next storey
  rise: number;
  base: number; // half width of the wall or columns below
  style: 'ribbed' | 'tiled' | 'gilded';
};
const covers = {
  ribbed: ['#b3a289', '#a8977f', '#bcab92', '#9f8f78'],
  tiled: ['#7d7365', '#6f665a', '#887d6d', '#756b5e'],
  gilded: ['#d9a648', '#c99339', '#e6b75a', '#d19c40'],
};
function roof(m: VillageMesh, { y, half, top, rise, base, style }: Roof) {
  const n = Math.ceil(half * 2.6),
    rows = 5,
    lift = 0.07 * half,
    drop = 0.26;
  for (const side of faces) {
    const at = facade(0, 0, side);
    // k runs -1..1 along the eave and t 0..1 up the slope; the hips flick up at the ends.
    const p = (k: number, t: number, dy = 0): V => {
      const w = half + (top - half) * t;
      return at(k * w, y + rise * t * (0.66 + 0.34 * t) + lift * Math.abs(k) ** 7 * (1 - t) ** 2 + dy, w);
    };
    const under = (k: number, t: number, dy = 0): V => {
      const w = half * 0.985 + (base - half * 0.985) * t;
      return at(k * w, y - drop + rise * 0.3 * t + lift * Math.abs(k) ** 7 * (1 - t) ** 2 + dy, w);
    };
    for (let j = -n; j < n; j++) {
      const l = j / n,
        r = (j + 1) / n;
      for (let i = 0; i < rows; i++)
        m.quad(p(l, i / rows), p(r, i / rows), p(r, (i + 1) / rows), p(l, (i + 1) / rows), covers[style][Math.abs(j * 3 + (style === 'ribbed' ? 0 : i * 5)) % 4]);
      // A dark board, a gilt line and a pleated red valance around the edge.
      m.quad(p(l, 0, -0.09), p(r, 0, -0.09), p(r, 0), p(l, 0), dark);
      m.quad(p(l, 0, -0.12), p(r, 0, -0.12), p(r, 0, -0.09), p(l, 0, -0.09), gilt);
      for (let f = 0; f < 2; f++) {
        const a = l + (f * (r - l)) / 2,
          b = a + (r - l) / 2;
        m.quad(p(a, 0, -0.42), p(b, 0, -0.42), p(b, 0, -0.12), p(a, 0, -0.12), f ? '#c8322b' : '#861c20');
        // Openwork leaves hanging below it.
        const mid = (a + b) / 2;
        m.tri(p(a, 0, -0.42), p(b, 0, -0.42), p(mid, 0, -0.6), f ? '#d8cdb4' : '#c4b697');
      }
      // Boards under the eaves.
      m.quad(under(l, 0), under(r, 0), under(r, 1), under(l, 1), j % 2 ? '#4a2a22' : '#3b211c');
    }
    // Raised seams on the wide metal roof, or rows of tile ends on the others.
    const seams = style === 'ribbed' ? Math.round(half * 2.1) : Math.round(half * 1.6);
    for (let i = -seams; i <= seams; i++) {
      const k = i / (seams + 0.4);
      for (let q = 0; q < 2; q++) m.branch(p(k, q / 2, 0.02), p(k, (q + 1) / 2, 0.02), 0.045, 0.04, style === 'ribbed' ? '#8f8069' : style === 'gilded' ? '#f0c566' : '#5d5449');
    }
    // Rafters, with carved and painted struts leaning out from the wall.
    const ribs = Math.round(half * 2.2);
    for (let i = -ribs; i <= ribs; i++) {
      const k = i / (ribs + 0.5);
      m.branch(under(k, 0.02, -0.05), under(k, 1, -0.05), 0.05, 0.05, i % 2 ? wood : edge);
    }
    const struts = Math.max(1, Math.round(base / 1.15));
    for (let i = -struts; i <= struts; i++) {
      const u = (i / struts) * base * 0.97,
        reach = half * 0.8;
      const foot = at(u, y - 1.25 - half * 0.06, base + 0.06),
        head = at((u * reach) / base, y - drop + rise * 0.07, reach);
      m.branch(foot, head, 0.075, 0.1, i % 2 ? '#8c4a2c' : '#7a3a26');
      const mix = (t: number, out = 0): V => [
        foot[0] + (head[0] - foot[0]) * t,
        foot[1] + (head[1] - foot[1]) * t + out,
        foot[2] + (head[2] - foot[2]) * t,
      ];
      for (const [t, r, c] of [
        [0.12, 0.12, '#2f7a52'],
        [0.42, 0.14, '#c23a2b'],
        [0.56, 0.1, gold],
        [0.66, 0.09, '#e6c9a0'],
        [0.88, 0.13, '#2f7a52'],
      ] as const)
        m.crown(...mix(t), r, c);
    }
    // Hip ridge, its rows of little birds, and the flying corner.
    for (let i = 0; i < rows; i++) m.branch(p(1, i / rows, 0.05), p(1, (i + 1) / rows, 0.05), 0.1, 0.09, style === 'gilded' ? '#b9832e' : '#4d443b');
    for (let i = 1; i < 8; i++) {
      const [x, h, z] = p(1, i / 9, 0.15);
      m.box(x, h, z, 0.1, 0.13, 0.1, '#393330');
      m.crown(x, h + 0.17, z, 0.05, '#393330');
    }
    const c = (d: number, dy: number) => at(half + d, y + lift + dy, half + d);
    m.branch(c(-0.05, -0.02), c(0.22, 0.12), 0.1, 0.06, gilt);
    m.branch(c(0.22, 0.12), c(0.32, 0.36), 0.06, 0.03, gilt);
    m.crown(...c(0.32, 0.42), 0.1, bright);
    m.tri(c(0.32, 0.46), c(0.52, 0.44), c(0.34, 0.36), bright);
    // Small wind bells along the eave.
    const bells = Math.round(half * 1.5);
    for (let i = -bells; i <= bells; i++) {
      const [x, h, z] = p(i / (bells + 0.3), 0, -0.74);
      m.box(x, h, z, 0.09, 0.12, 0.09, gold);
      m.tri([x - 0.05, h, z], [x + 0.05, h, z], [x, h - 0.12, z], bright);
    }
  }
}

/** Stepped red cornices that carry an upper storey clear of the roof below. */
function gallery(m: VillageMesh, y: number, half: number) {
  for (const [dy, out, h, c] of [
    [0, 0.12, 0.16, dark],
    [0.16, 0.26, 0.12, crimson],
    [0.28, 0.4, 0.1, gold],
    [0.38, 0.52, 0.16, '#8e2320'],
    [0.54, 0.44, 0.08, edge],
  ] as const)
    m.box(0, y + dy, 0, 2 * (half + out), h, 2 * (half + out), c);
}
/** Gilded window bays on an upper storey wall. */
function gildedBays(m: VillageMesh, y: number, half: number, h: number, bays: number) {
  for (const side of faces) {
    const at = facade(0, 0, side);
    const box = (x: number, v: number, z: number, w: number, bh: number, d: number, c: string) =>
      m.box(...at(x, v, z), side % 2 ? d : w, bh, side % 2 ? w : d, c);
    const pitch = (2 * half) / bays;
    for (let i = 0; i < bays; i++) {
      const x = (i - (bays - 1) / 2) * pitch;
      box(x, y, half + 0.05, pitch * 0.74, h, 0.09, gold);
      arch(m, at, x, y + 0.06, half + 0.1, pitch * 0.5, h * 0.86, '#5c1d1a');
      for (const s of signs) box(x + s * pitch * 0.33, y + 0.03, half + 0.11, 0.06, h * 0.94, 0.05, bright);
      box(x, y + h, half + 0.09, pitch * 0.86, 0.09, 0.2, '#c48430');
      m.crown(...at(x, y + h * 0.5, half + 0.14), Math.min(0.17, pitch * 0.15), '#d8902f');
    }
    for (let i = 0; i <= bays; i++) box((i - bays / 2) * pitch * 0.985, y - 0.05, half + 0.07, 0.12, h + 0.18, 0.13, wood);
  }
}
/** Mahakal in the shrine: black stone, round eyes, a gilded crown and marigold garlands. */
function deity(m: VillageMesh, y: number, z: number) {
  m.box(0, y, z, 1.25, 0.28, 0.7, '#b9832e', gold);
  for (const s of signs) {
    m.branch([s * 0.24, y + 0.28, z], [s * 0.3, y + 0.72, z], 0.15, 0.2, soot);
    m.branch([s * 0.42, y + 1.18, z], [s * 0.58, y + 0.86, z + 0.16], 0.12, 0.09, soot);
    m.branch([s * 0.58, y + 0.86, z + 0.16], [s * 0.2, y + 1.0, z + 0.36], 0.09, 0.07, soot);
    m.crown(s * 0.36, y + 0.32, z + 0.14, 0.1, gold);
    m.crown(s * 0.135, y + 1.56, z + 0.3, 0.095, '#fdf8ea');
    m.crown(s * 0.135, y + 1.555, z + 0.375, 0.045, '#121014');
    m.crown(s * 0.36, y + 1.46, z + 0.04, 0.09, gold);
    for (let i = 0; i < 9; i++) m.crown(s * (0.38 - 0.043 * i), y + 1.25 - 0.4 * Math.sin((i / 8) * 1.57), z + 0.2 + 0.018 * i, 0.062, i % 3 ? '#f6a21c' : '#d9481d');
  }
  m.crown(0, y + 0.9, z + 0.04, 0.46, soot);
  m.crown(0, y + 1.5, z + 0.06, 0.33, soot);
  m.crown(0, y + 1.69, z + 0.36, 0.05, '#c8322b');
  m.box(0, y + 1.3, z + 0.33, 0.24, 0.055, 0.05, '#c8322b');
  m.box(0, y + 0.72, z + 0.36, 0.62, 0.12, 0.08, gold);
  m.box(0, y + 1.74, z + 0.06, 0.62, 0.13, 0.5, gold);
  for (let i = -2; i <= 2; i++) {
    const h = 0.34 - 0.07 * Math.abs(i);
    m.tri([i * 0.14 - 0.08, y + 1.87, z + 0.3], [i * 0.14 + 0.08, y + 1.87, z + 0.3], [i * 0.15, y + 1.87 + h, z + 0.28], bright);
    m.crown(i * 0.14, y + 1.92, z + 0.33, 0.045, '#c8322b');
  }
}
const pagodaRoofs: Roof[] = [
  { y: 4.15, half: 6.15, top: 1.95, rise: 2.35, base: 3.5, style: 'ribbed' },
  { y: 8.55, half: 4.0, top: 1.2, rise: 1.45, base: 1.75, style: 'tiled' },
  { y: 11.75, half: 2.45, top: 0.16, rise: 1.65, base: 1.02, style: 'gilded' },
];
export function mahankalPagoda() {
  const m = villageMesh(true);
  // Two stone steps, the last one worn along its edge.
  m.box(0, 0, 0, 9.2, 0.28, 9.2, '#8f8578', '#b8ab99');
  m.box(0, 0.28, 0, 8.4, 0.27, 8.4, '#877d71', '#c2b5a2');
  const floor = 0.55;
  // The shrine room: brick with timber bands, open to the front.
  const r = 2.35,
    top = 4.75;
  m.box(0, floor, -0.5, 2 * r, top - floor, 2 * r - 1, brick);
  for (const s of signs) m.box(s * (r / 2 + 0.55), floor, r - 0.5, r - 1.1, top - floor, 1, brick);
  m.box(0, floor + 2.75, r - 0.5, 2.3, top - floor - 2.75, 1, brick);
  m.box(0, floor, r - 0.98, 2.3, 2.75, 0.05, '#2a1717');
  for (const y of [floor, 2.0, 3.5]) for (const s of signs) {
    m.box(s * (r + 0.02), y, 0, 0.1, 0.13, 2 * r + 0.1, wood);
    m.box(0, y, -r - 0.02, 2 * r + 0.1, 0.13, 0.1, wood);
    m.box(s * (r / 2 + 0.62), y, r + 0.02, r - 1.24, 0.13, 0.1, wood);
  }
  deity(m, floor, r - 0.55);
  // The gilded door frame and torana over the shrine.
  for (const s of signs)
    for (let k = 0; k < 3; k++) m.box(s * (1.13 + k * 0.13), floor, r + 0.04 + 0.04 * k, 0.12, 2.75 - k * 0.04, 0.12, [gold, crimson, '#c48430'][k]);
  for (let k = 0; k < 3; k++) m.box(0, floor + 2.72 + k * 0.1, r + 0.08, 2.75 + k * 0.22, 0.1, 0.2 + k * 0.08, [gold, crimson, '#c48430'][k]);
  const front = facade(0, 0, 0);
  arch(m, front, 0, floor + 3.0, r + 0.26, 2.3, 1.15, '#b9832e');
  arch(m, front, 0, floor + 3.02, r + 0.29, 1.95, 0.98, gold);
  relief(m, front, floor + 3.04, r + 0.31, 0.88, '#9a5d1f', bright);
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    m.crown(1.15 * Math.cos(a), floor + 3.05 + 1.1 * Math.sin(a), r + 0.3, 0.09, i % 2 ? bright : '#c8322b');
  }
  for (const side of [1, 2, 3]) {
    doorway(m, side, floor, r, true, 1.4, 2.2);
    for (const s of signs) niche(m, side, s * 1.66, floor + 0.95, r, 1.15, true);
  }
  for (const s of signs) niche(m, 0, s * 1.86, floor + 0.95, r, 0.95);
  // Timber columns around the walk, a deep lintel with brass, and butter lamps between.
  const posts = [-3.4, -1.2, 1.2, 3.4];
  for (const a of posts) for (const b of posts) if (Math.abs(a) > 3 || Math.abs(b) > 3) column(m, a, floor, b);
  for (const s of signs) {
    for (const [y, h, d, c] of [
      [3.6, 0.2, 0.44, wood],
      [3.8, 0.12, 0.52, gold],
      [3.92, 0.24, 0.46, crimson],
      [4.16, 0.16, 0.56, dark],
    ] as const) {
      m.box(0, y, s * 3.4, 7.2, h, d, c);
      m.box(s * 3.4, y, 0, d, h, 7.2, c);
    }
  }
  m.box(0, 4.5, 0, 7.1, 0.1, 7.1, '#3b211c');
  for (const side of faces) {
    const at = facade(0, 0, side);
    for (const c of [-2.3, 0, 2.3]) {
      if (side === 0 && c === 0) continue;
      const box = (y: number, w: number, h: number, d: number, col: string) => m.box(...at(c, y, 3.4), side % 2 ? d : w, h, side % 2 ? w : d, col);
      box(floor, 1.9, 0.12, 0.2, wood);
      box(floor + 0.72, 1.9, 0.09, 0.16, '#b9832e');
      for (let i = -4; i <= 4; i++) {
        const [x, y, z] = at(c + i * 0.21, floor + 0.12, 3.4);
        m.box(x, y, z, 0.05, 0.6, 0.05, '#c48430');
        m.crown(x, floor + 0.86, z, 0.06, i % 2 ? '#fff0b0' : gold);
      }
    }
  }
  // Upper storeys.
  m.box(0, 6.1, 0, 3.5, 3.2, 3.5, '#7c1f1d');
  gallery(m, 6.35, 1.75);
  gildedBays(m, 7.05, 1.75, 1.05, 3);
  m.box(0, 9.6, 0, 2.04, 2.9, 2.04, '#7c1f1d');
  gallery(m, 9.75, 1.02);
  gildedBays(m, 10.42, 1.02, 0.85, 2);
  pagodaRoofs.forEach((q) => roof(m, q));
  // Golden pinnacle under a little parasol.
  const peak = pagodaRoofs[2].y + pagodaRoofs[2].rise;
  m.box(0, peak - 0.1, 0, 0.62, 0.16, 0.62, gold);
  finial(m, 0, peak + 0.04, 0, 0.78, gold);
  m.branch([0, peak + 1.3, 0], [0, peak + 1.75, 0], 0.03, 0.02, bright);
  turn(m, 0, peak + 1.55, 0, 0.34, [[0.17, 0.02, bright]], 12);
  // The long gilded banner from the pinnacle down over all three roofs.
  const ribbon: V[] = [
    [0.12, peak + 0.2, 0.25],
    [0.5, 11.9, 2.75],
    [1.05, 8.55, 4.4],
    [1.75, 4.75, 6.45],
    [1.85, 2.75, 6.6],
  ];
  for (let i = 1; i < ribbon.length; i++) {
    const [a, b] = [ribbon[i - 1], ribbon[i]];
    const parts = 8;
    for (let k = 0; k < parts; k++) {
      const q = (t: number, x: number): V => [a[0] + (b[0] - a[0]) * t + x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + 0.02];
      m.quad(q((k + 1) / parts, -0.17), q((k + 1) / parts, 0.17), q(k / parts, 0.17), q(k / parts, -0.17), k % 2 ? '#d9a13a' : '#f1c662');
      const [x, y, z] = q((k + 0.5) / parts, 0);
      m.crown(x, y, z + 0.03, 0.06, '#a8641f');
    }
  }
  m.tri([1.68, 2.75, 6.62], [2.02, 2.75, 6.62], [1.85, 2.35, 6.62], bright);
  return m.vertices();
}

// ---------------------------------------------------------------------------
// The street front: wall, iron fence, gate, lions, steps and shrines.
function ironFence(m: VillageMesh, x0: number, x1: number, y: number, z: number) {
  const mid = (x0 + x1) / 2,
    w = x1 - x0;
  for (const [dy, h] of [
    [0.05, 0.06],
    [0.42, 0.045],
    [1.08, 0.06],
  ])
    m.box(mid, y + dy, z, w, h, 0.07, iron);
  const n = Math.round(w / 0.2);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i * w) / n;
    const tall = i % 6 === 0;
    m.box(x, y, z, tall ? 0.07 : 0.035, tall ? 1.42 : 1.24, tall ? 0.07 : 0.035, tall ? ironLight : iron);
    m.quad([x - 0.055, y + 1.3 + (tall ? 0.16 : 0), z], [x, y + 1.22 + (tall ? 0.16 : 0), z], [x + 0.055, y + 1.3 + (tall ? 0.16 : 0), z], [x, y + 1.44 + (tall ? 0.18 : 0), z], ironLight);
    // A ring in each bay at the foot and a pointed arch above it.
    if (i < n && i % 2 === 0) {
      const c = x + w / n;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2,
          b = ((k + 1) / 10) * Math.PI * 2;
        const q = (t: number, r: number): V => [c + r * Math.cos(t), y + 0.245 + r * Math.sin(t), z + 0.03];
        m.quad(q(a, 0.13), q(b, 0.13), q(b, 0.165), q(a, 0.165), ironLight);
      }
      for (const s of signs) m.branch([c + s * 0.19, y + 0.78, z], [c, y + 1.06, z], 0.016, 0.016, ironLight);
    }
  }
}
/** A stained lime wall between two points, with streaks, patches and a coping. */
function limeWall(m: VillageMesh, x0: number, x1: number, top: number) {
  const mid = (x0 + x1) / 2,
    w = x1 - x0;
  m.box(mid, 0, -0.35, w, top, 0.7, cream);
  m.box(mid, top, -0.35, w, 0.13, 0.86, creamShade, '#ddd2c0');
  m.box(mid, pavement, 0.02, w, 0.34, 0.06, '#b3a593');
  for (let i = 0; i < w * 1.6; i++) {
    const f = Math.abs(Math.sin(i * 12.9 + x0) * 43.7) % 1,
      g = Math.abs(Math.sin(i * 4.1 + x0) * 17.3) % 1;
    const x = x0 + 0.2 + f * (w - 0.4),
      h = 0.3 + g * 1.1;
    m.quad([x - 0.05 - 0.05 * g, top - h, 0.004], [x + 0.03 + 0.05 * f, top - h, 0.004], [x + 0.1, top, 0.004], [x - 0.1, top, 0.004], i % 3 ? '#d6cbb9' : '#c9bca9');
  }
}
/** A golden temple lion, sitting up with a raised paw; s mirrors it. */
function goldenLion(m: VillageMesh, x: number, y: number, z: number, s: number) {
  const mane = '#b9742a';
  const c = (u: number, v: number, w: number, r: number, col = gold) => m.crown(x + s * u, y + v, z + w, r, col);
  const limb = (a: V, b: V, r: number, t: number, col = gold) =>
    m.branch([x + s * a[0], y + a[1], z + a[2]], [x + s * b[0], y + b[1], z + b[2]], r, t, col);
  c(0.3, 0.24, 0, 0.24);
  limb([0.34, 0.24, 0], [0, 0.72, 0.04], 0.22, 0.19);
  for (const w of [-0.12, 0.13]) {
    limb([0.3, 0.2, w], [0.1, 0.04, w], 0.11, 0.07);
    c(0.05, 0.05, w, 0.09);
  }
  limb([0.02, 0.6, 0.12], [-0.2, 0.5, 0.14], 0.08, 0.06);
  limb([-0.2, 0.5, 0.14], [-0.3, 0.68, 0.15], 0.06, 0.06);
  limb([0.06, 0.56, -0.1], [-0.08, 0.1, -0.1], 0.08, 0.06);
  c(-0.05, 0.92, 0.04, 0.2);
  c(-0.21, 0.87, 0.05, 0.11, bright);
  c(-0.31, 0.85, 0.05, 0.05, '#7c2b1e');
  for (let i = 0; i < 11; i++) {
    const a = 0.5 + i * 0.42;
    c(0.07 + 0.2 * Math.cos(a) * 0.6, 0.93 + 0.23 * Math.sin(a), 0.04 + 0.12 * Math.cos(a * 2.3), 0.09, i % 2 ? mane : '#d8922f');
  }
  for (const w of [-0.05, 0.14]) c(-0.18, 0.97, w, 0.035, '#fff6dd');
  // A tail curling up over the back.
  const tail: V[] = [
    [0.48, 0.18, 0],
    [0.68, 0.38, 0],
    [0.62, 0.72, 0],
    [0.42, 0.86, 0],
    [0.46, 1.06, 0],
  ];
  for (let i = 1; i < tail.length; i++) limb(tail[i - 1], tail[i], 0.06, 0.055);
  c(0.48, 1.12, 0, 0.11, mane);
}
function lampPost(m: VillageMesh, x: number, y: number, z: number, h: number, colour: string) {
  m.box(x, y, z, 0.24, 0.3, 0.24, colour);
  m.branch([x, y + 0.3, z], [x, y + h, z], 0.065, 0.05, colour);
  for (const k of [0.45, h * 0.55, h - 0.12]) m.crown(x, y + k, z, 0.11, iron);
  m.box(x, y + h, z, 0.42, 0.06, 0.1, iron);
  m.box(x, y + h + 0.06, z, 0.24, 0.3, 0.24, '#3a5046');
  m.box(x, y + h + 0.1, z, 0.26, 0.2, 0.18, '#fff0c4');
  m.crown(x, y + h + 0.44, z, 0.12, iron);
  m.branch([x, y + h + 0.5, z], [x, y + h + 0.72, z], 0.03, 0.005, iron);
}
export function mahankalFront() {
  const m = villageMesh(true);
  const { gate, steps } = temple;
  const gx = gate.x,
    left = -9.6,
    right = 11.6;
  limeWall(m, left, gx - 1.45, wallTop);
  limeWall(m, gx + 1.45, right, wallTop);
  ironFence(m, left, gx - 1.7, wallTop + 0.13, -0.35);
  ironFence(m, gx + 1.7, right, wallTop + 0.13, -0.35);
  for (const x of [-6.6, -0.6, 8.8]) lampPost(m, x, wallTop + 0.13, -0.35, 2.1, iron);
  // Gate piers and the arch over the doorway.
  const spring = court + 2.05,
    rIn = gate.half,
    rOut = 1.36;
  for (const s of signs) {
    m.box(gx + s * 1.17, 0, -0.35, 0.44, spring, 0.98, cream);
    m.box(gx + s * 1.62, 0, -0.35, 0.5, spring + 0.72, 0.9, '#ded4c3');
    m.box(gx + s * 1.62, spring + 0.72, -0.35, 0.64, 0.13, 1.04, creamShade);
    m.box(gx + s * 1.17, spring - 0.12, -0.35, 0.52, 0.13, 1.06, '#efe7d8');
    m.box(gx + s * 0.98, court, 0.06, 0.1, 2.03, 0.12, '#8a2a22');
    // The red doors stand open against the inside of the wall.
    m.box(gx + s * (rIn - 0.06), court, -1.22, 0.07, 2, 0.82, crimson);
    for (const y of [0.25, 1.05]) m.box(gx + s * (rIn - 0.1), court + y, -1.22, 0.03, 0.62, 0.6, '#7d1f1b');
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI,
      b = ((i + 1) / 16) * Math.PI;
    const q = (t: number, r: number, z: number): V => [gx + r * Math.cos(t), spring + r * Math.sin(t), z];
    m.quad(q(a, rIn, 0.16), q(a, rOut, 0.16), q(b, rOut, 0.16), q(b, rIn, 0.16), i % 2 ? cream : '#efe7d8');
    m.quad(q(a, rOut, 0.16), q(a, rOut, -0.84), q(b, rOut, -0.84), q(b, rOut, 0.16), creamShade);
    m.quad(q(a, rIn, 0.16), q(a, rIn, -0.84), q(b, rIn, -0.84), q(b, rIn, 0.16), stain);
    m.quad(q(a, rIn, -0.84), q(a, rOut, -0.84), q(b, rOut, -0.84), q(b, rIn, -0.84), cream);
    m.quad(q(a, rOut, 0.2), q(a, rOut + 0.1, 0.2), q(b, rOut + 0.1, 0.2), q(b, rOut, 0.2), '#d2b98c');
  }
  // Green iron fan in the arch and the name over the door.
  for (let i = 1; i < 12; i++) {
    const a = (i / 12) * Math.PI;
    m.branch([gx, spring + 0.06, -0.1], [gx + rIn * Math.cos(a), spring + rIn * Math.sin(a), -0.1], 0.018, 0.018, ironLight);
  }
  for (const r of [0.28, 0.6])
    for (let i = 0; i < 12; i++) {
      const p = (k: number): V => [gx + r * Math.cos((k / 12) * Math.PI), spring + r * Math.sin((k / 12) * Math.PI), -0.08];
      m.branch(p(i), p(i + 1), 0.016, 0.016, ironLight);
    }
  m.box(gx, spring - 0.1, -0.1, 2 * rIn, 0.12, 0.2, ironLight);
  m.box(gx, spring - 0.46, 0.13, 1.86, 0.36, 0.06, crimson);
  label(m, 'महाकाल मन्दिर', gx, spring - 0.41, 0.165, 0.26, bright);
  // Lions either side of a golden kalash on top of the arch.
  const crest = spring + rOut + 0.02;
  m.box(gx, crest - 0.08, -0.34, 0.8, 0.16, 0.7, creamShade);
  turn(m, gx, crest + 0.08, -0.34, 0.2, [
    [0.1, 0.13, gold],
    [0.24, 0.3, bright],
    [0.18, 0.12, gold],
    [0.08, 0.2, bright],
    [0.06, 0.13, gold],
    [0.4, 0.01, bright],
  ], 12);
  for (const s of signs) {
    m.box(gx + s * 0.92, crest - 0.52, -0.34, 0.62, 0.36, 0.6, creamShade);
    goldenLion(m, gx + s * 0.78, crest - 0.17, -0.34, s);
  }

  // Twin flights with a landing: worn red treads, solid stringers, red railings and the
  // hexagram panel facing the road.
  const w = steps.width,
    L = steps.landing;
  m.box(gx, 0, w / 2 - 0.01, 2 * L, court, w, '#b3a493', '#a1604c');
  for (const s of signs) {
    for (let i = 0; i < steps.count; i++) {
      const h = pavement + temple.floor - i * steps.rise - steps.rise;
      if (h <= pavement) continue;
      m.box(gx + s * (L + steps.run * (i + 0.5)), 0, w / 2 - 0.02, steps.run, h, w - 0.04, '#7e4a3e', i % 2 ? '#a1604c' : '#96584a');
      m.box(gx + s * (L + steps.run * (i + 1) - 0.02), h - 0.05, w / 2 - 0.02, 0.05, 0.05, w - 0.03, '#c08a72');
    }
    const from: V = [gx + s * L, court, w],
      to: V = [gx + s * (flightEnd - 0.1), pavement + 0.05, w];
    const along = (t: number, up: number): V => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + up, w];
    m.quad(along(0, -court), along(1, -to[1]), along(1, 0.06), along(0, 0.06), '#a89888');
    m.quad(along(0, 0.02), along(1, 0.02), along(1, 0.1), along(0, 0.1), '#8f2a25');
    for (const up of [0.98, 0.72, 0.24]) m.branch(along(0, up), along(1, up), up > 0.9 ? 0.045 : 0.028, up > 0.9 ? 0.045 : 0.028, up > 0.9 ? '#c22e29' : '#8f2a25');
    for (let i = 1; i < 10; i++) m.branch(along(i / 10, 0.08), along(i / 10, 0.96), 0.02, 0.02, '#2c2a2c');
    // Rosettes between the bars.
    for (const t of [0.22, 0.5, 0.78]) {
      const [x, y] = along(t, 0.5);
      for (let k = 0; k < 10; k++) {
        const q = (a: number, r: number): V => [x + r * Math.cos((a * Math.PI) / 5), y + r * Math.sin((a * Math.PI) / 5), w + 0.02];
        m.quad(q(k, 0.13), q(k + 1, 0.13), q(k + 1, 0.17), q(k, 0.17), '#c22e29');
        if (k % 2) m.quad(q(k, 0.02), q(k + 0.6, 0.02), q(k + 0.6, 0.14), q(k, 0.14), '#2c2a2c');
      }
    }
    lampPost(m, gx + s * (flightEnd + 0.05), pavement, w + 0.02, 1.95, '#a82a24');
    // Cast newels on the landing.
    m.branch([gx + s * L, court, w], [gx + s * L, court + 1.15, w], 0.07, 0.06, iron);
    for (const k of [0.12, 0.6, 1.05]) m.crown(gx + s * L, court + k, w, 0.11, iron);
    m.branch([gx + s * L, court + 1.15, w], [gx + s * L, court + 1.45, w], 0.09, 0.005, ironLight);
  }
  for (const y of [0.08, 1.02]) m.box(gx, court + y, w, 2 * L, 0.06, 0.06, '#c22e29');
  const star = (k: number, r: number): V => [gx + r * Math.sin((k * Math.PI) / 3), court + 0.56 + r * Math.cos((k * Math.PI) / 3), w + 0.03];
  for (const o of [0, 1]) for (let k = 0; k < 3; k++) m.branch(star(o + 2 * k, 0.42), star(o + 2 * k + 2, 0.42), 0.024, 0.024, '#2c2a2c');
  for (let k = 0; k < 24; k++) m.branch(star(k / 4, 0.45), star((k + 1) / 4, 0.45), 0.02, 0.02, '#c22e29');
  m.crown(gx, court + 0.56, w + 0.03, 0.1, gold);
  for (const s of signs) for (const x of [0.62, 0.82, 1.02]) m.box(gx + s * x, court + 0.08, w, 0.03, 0.96, 0.03, '#2c2a2c');

  // Red brick shrines on the pavement, each with a small deity, lamps and marigolds.
  for (const x of wallShrines) {
    m.box(x, 0, 0.52, 1.5, 0.3, 1.04, '#74675f', '#9d8f83');
    m.box(x, 0.3, 0.5, 1.28, 1.3, 0.92, '#b4362a');
    const at = facade(x, 0, 0);
    arch(m, at, 0, 0.42, 0.965, 0.86, 1.08, '#d8a24a');
    arch(m, at, 0, 0.42, 0.97, 0.74, 1.0, '#231619');
    relief(m, at, 0.44, 0.972, 0.86, '#6b3a22', '#e08a2e');
    for (const s of signs) {
      m.quad([x + s * 0.84, 1.52, 1.12], [x, 2.2, 1.12], [x, 2.2, -0.02], [x + s * 0.84, 1.52, -0.02], s > 0 ? '#93281f' : '#a52f24');
      m.branch([x + s * 0.84, 1.54, 1.12], [x, 2.22, 1.12], 0.06, 0.06, '#d4573f');
    }
    m.tri([x - 0.7, 1.58, 0.97], [x + 0.7, 1.58, 0.97], [x, 2.14, 0.97], '#c0402f');
    m.crown(x, 2.28, 1.08, 0.1, gold);
    for (let i = -3; i <= 3; i++) {
      m.crown(x + i * 0.12, 0.36, 1.0, 0.055, i % 2 ? '#f6a21c' : '#d9481d');
      m.crown(x + i * 0.13, 1.5 - 0.02 * i * i, 1.0, 0.05, '#f6a21c');
    }
  }
  // Strings of prayer flags from the pagoda's lower eaves to both houses and the road.
  const roofEdge: V = [temple.pagoda.x + 4.5, court + 4.3, temple.pagoda.z + 6.1];
  prayerFlags(m, [-9.8, 6.1, 0.3], [gx - 1.6, 5.6, 0.25], 0.75, 30);
  prayerFlags(m, [gx + 1.6, 5.6, 0.25], [12.2, 6.1, 0.3], 0.45, 20);
  prayerFlags(m, [-9.8, 5.7, -0.8], roofEdge, 0.7, 34);
  prayerFlags(m, roofEdge, [12.2, 6, -0.6], 0.5, 22);
  return m.vertices();
}

// ---------------------------------------------------------------------------
// The houses either side of the courtyard and the shops at both ends.
/** The dark carved Newar window: stepped sill and lintel, twisted posts, side wings and shutters. */
function carvedWindow(m: VillageMesh, x: number, y: number, z: number) {
  const at = facade(x, 0, 0);
  const deep = '#2b1a17',
    mid = '#4b2c22',
    light = '#6d4531';
  m.box(x, y + 0.3, z + 0.02, 2.5, 2.1, 0.06, deep);
  // Panelled shutters under a cusped arch.
  for (const s of signs) {
    m.box(x + s * 0.4, y + 0.36, z + 0.08, 0.76, 1.86, 0.05, mid);
    for (let r = 0; r < 4; r++) for (const u of [-0.17, 0.17]) m.box(x + s * 0.4 + u, y + 0.46 + r * 0.42, z + 0.12, 0.24, 0.32, 0.03, light);
    // Beaded posts in three orders.
    for (let k = 0; k < 3; k++) {
      const u = x + s * (0.9 + k * 0.17);
      m.box(u, y + 0.3, z + 0.12 + k * 0.03, 0.12, 2.06, 0.12, k % 2 ? mid : light);
      for (let b = 0; b < 8; b++) m.crown(u, y + 0.44 + b * 0.25, z + 0.2 + k * 0.03, 0.065, k % 2 ? light : mid);
    }
    // The flared wings that step out above and below.
    for (let k = 0; k < 6; k++) {
      m.box(x + s * (1.42 + k * 0.075), y + 0.3 + k * 0.02, z + 0.08, 0.09, 0.78 - k * 0.115, 0.12, k % 2 ? mid : deep);
      m.box(x + s * (1.42 + k * 0.05), y + 1.62 + k * 0.1, z + 0.08, 0.09, 0.8 - k * 0.1, 0.12, k % 2 ? mid : deep);
    }
    m.crown(x + s * 1.2, y - 0.12, z + 0.12, 0.2, mid);
  }
  arch(m, at, 0, y + 1.75, z + 0.16, 1.3, 0.62, light);
  arch(m, at, 0, y + 1.75, z + 0.165, 1.12, 0.5, deep);
  // Sill and lintel courses with teeth between them.
  for (const [dy, w, h, d, c] of [
    [0.18, 3.7, 0.12, 0.32, light],
    [0.05, 3.5, 0.13, 0.26, mid],
    [-0.06, 2.6, 0.11, 0.2, deep],
    [2.36, 3.3, 0.12, 0.3, light],
    [2.48, 3.6, 0.1, 0.36, deep],
    [2.58, 3.9, 0.13, 0.46, mid],
    [2.71, 4.2, 0.09, 0.56, light],
  ] as const)
    m.box(x, y + dy, z + d / 2, w, h, d, c);
  for (let i = 0; i < 23; i++) {
    m.box(x - 1.65 + i * 0.15, y + 2.49, z + 0.4, 0.075, 0.08, 0.06, light);
    m.box(x - 1.65 + i * 0.15, y + 0.08, z + 0.29, 0.075, 0.08, 0.05, light);
  }
  for (const s of signs) {
    m.branch([x + s * 2.05, y + 2.72, z + 0.3], [x + s * 2.4, y + 2.95, z + 0.34], 0.1, 0.03, mid);
    m.box(x + s * 0.35, y - 0.2, z + 0.1, 0.5, 0.14, 0.14, mid);
  }
}
function pipe(m: VillageMesh, x: number, y0: number, y1: number) {
  m.branch([x, y0, 0.12], [x, y1, 0.12], 0.06, 0.06, '#c8beae');
  for (let y = y0 + 0.6; y < y1; y += 1.5) m.box(x, y, 0.1, 0.18, 0.06, 0.16, '#8d8479');
}
function carvedHouse(m: VillageMesh, x0: number, x1: number, windowX: number, nicheX: number) {
  const mid = (x0 + x1) / 2,
    w = x1 - x0,
    top = 4.75;
  m.box(mid, 0, -6, w, top, 12, cream);
  m.box(mid, pavement, 0.02, w, 0.4, 0.06, '#b3a593');
  for (let i = 0; i < 16; i++) {
    const f = Math.abs(Math.sin(i * 7.7 + x0) * 31.3) % 1;
    const x = x0 + 0.3 + f * (w - 0.6),
      h = 0.4 + 0.9 * (Math.abs(Math.sin(i * 3.3)) % 1);
    m.quad([x - 0.09, top - h, 0.004], [x + 0.05, top - h, 0.004], [x + 0.12, top, 0.004], [x - 0.12, top, 0.004], i % 2 ? '#d6cbb9' : '#c9bca9');
  }
  // The thin concrete slab that shades the wall, and the slotted parapet above it.
  m.box(mid, top, -5.6, w + 0.5, 0.16, 13, slab, '#a49a8f');
  slottedParapet(m, x0 + 0.1, x1 - 0.1, top + 0.16, -0.2, 1.15, '#e9e2d6');
  carvedWindow(m, windowX, 1.45, 0.02);
  // An arched stone niche and a relief panel at the foot of the wall.
  const at = facade(nicheX, 0, 0);
  arch(m, at, 0, 0.3, 0.06, 1.3, 1.1, '#8f8475');
  arch(m, at, 0, 0.3, 0.07, 1.12, 0.98, '#27201f');
  relief(m, at, 0.33, 0.08, 0.9, '#4d443d', '#8d8175');
  m.box(nicheX + 1.7, 0.45, 0.05, 0.82, 0.72, 0.1, '#5e554c');
  relief(m, facade(nicheX + 1.7, 0, 0), 0.5, 0.105, 0.6, '#736a5f', '#978b7d', true);
  pipe(m, x1 - 0.35, pavement, top);
  for (const x of [x0 + 0.7, x1 - 0.9]) m.box(x, 3.3, 0.05, 0.5, 0.62, 0.09, '#2e2320');
}
/** A yellow-framed window with green shutters, on any wall. */
function greenWindow(m: VillageMesh, at: ReturnType<typeof facade>, x: number, y: number) {
  arch(m, at, x, y - 0.1, 0.03, 1.62, 2.42, '#e2bd57');
  arch(m, at, x, y - 0.02, 0.045, 1.36, 2.2, '#f2dc97');
  const pane = (u: number, v: number, w: number, h: number, z: number, c: string) =>
    m.quad(at(x + u - w / 2, y + v, z), at(x + u + w / 2, y + v, z), at(x + u + w / 2, y + v + h, z), at(x + u - w / 2, y + v + h, z), c);
  pane(0, 0, 1.12, 1.92, 0.06, '#184a36');
  for (const s of signs) {
    pane(s * 0.28, 0.06, 0.48, 1.8, 0.075, '#226247');
    for (let k = 0; k < 12; k++) pane(s * 0.28, 0.14 + k * 0.142, 0.4, 0.045, 0.085, '#174534');
  }
  pane(0, -0.2, 1.75, 0.12, 0.09, '#e2bd57');
}
function whiteShops(m: VillageMesh, x0: number, x1: number, names: string[], seed: number, openEnd: number) {
  const mid = (x0 + x1) / 2,
    w = x1 - x0,
    top = 7.1,
    white = '#ece7de';
  m.box(mid, 0, -6, w, top, 12, white);
  const bay = w / names.length;
  names.forEach((name, i) => shopfront(m, x0 + bay * (i + 0.5), bay, name, ['#7a2320', '#23563f', '#2b4c86'][(i + seed) % 3], '#fff2d6', i + seed));
  // Goods stacked outside.
  for (let i = 0; i < 8; i++) {
    const x = x0 + 0.7 + i * (w / 8);
    if (i % 3 === 2) continue;
    m.box(x, pavement, 0.62, 0.62, 0.42, 0.45, ['#b07b43', '#c8a15f', '#5d7f9c'][i % 3]);
    for (let k = 0; k < 4; k++) m.crown(x - 0.2 + 0.13 * k, pavement + 0.5, 0.62 + 0.08 * (k % 2), 0.11, ['#f6a21c', '#d9481d', '#e7d34f', '#89a944'][(k + i) % 4]);
  }
  m.box(mid, 3.42, 0.62, w + 0.3, 0.12, 1.5, '#a9a096', '#bdb4a9');
  const front = facade(mid, 0, 0);
  for (let i = 0; i < Math.round(w / 3.3); i++) greenWindow(m, front, (i - (Math.round(w / 3.3) - 1) / 2) * 3.3, 4.2);
  // The end wall, seen from the side lane.
  if (openEnd) {
    const x = openEnd < 0 ? x0 : x1,
      at = facade(x, -6, openEnd < 0 ? 3 : 1);
    for (const u of [-3.6, 0, 3.6]) greenWindow(m, at, u, 4.2);
    for (const u of [-3.4, 0.4]) {
      arch(m, at, u, 0.1, 0.03, 1.5, 2.6, '#d6cdbd');
      arch(m, at, u, 0.1, 0.045, 1.2, 2.4, '#5a3226');
    }
  }
  m.box(mid, top, -5.8, w + 0.5, 0.18, 12.7, '#bcb3a6');
  slottedParapet(m, x0, x1, top + 0.18, 0.2, 1.05, white);
  // Round medallion over the middle of the parapet, and a black water tank behind.
  const y = top + 1.45;
  for (let i = 0; i < 18; i++) {
    const q = (k: number, r: number, z: number): V => [mid + r * Math.cos((k * Math.PI) / 9), y + r * Math.sin((k * Math.PI) / 9), z];
    m.quad(q(i, 0.62, 0.36), q(i, 0.95, 0.36), q(i + 1, 0.95, 0.36), q(i + 1, 0.62, 0.36), white);
    m.quad(q(i, 0.95, 0.36), q(i, 0.95, 0.1), q(i + 1, 0.95, 0.1), q(i + 1, 0.95, 0.36), '#cfc7ba');
    m.tri([mid, y, 0.3], q(i, 0.62, 0.3), q(i + 1, 0.62, 0.3), i % 2 ? '#dcd5c8' : '#cfc7ba');
  }
  m.crown(mid, y, 0.34, 0.24, white);
  turn(m, mid + w * 0.25, top + 0.2, -6, 0.75, [[1.25, 0.75, '#1f2226'], [0.25, 0.35, '#2c3036'], [0.05, 0.01, '#2c3036']], 14);
}
export function mahankalHouses() {
  const m = villageMesh(true);
  whiteShops(m, -30, -20, ['PUJA STORE', 'TEA HOUSE', 'FRUITS'], 1, -1);
  carvedHouse(m, -20, -9.6, -14.4, -17.8);
  carvedHouse(m, 11.6, 20, 16.2, 13.1);
  whiteShops(m, 20, 30, ['PHOTO HOUSE', 'SWEETS', 'BOOKS'], 2, 0);
  prayerFlags(m, [-30, 8.6, 0.5], [-20, 8.4, 0.5], 0.5, 22);
  prayerFlags(m, [20, 8.4, 0.5], [30, 8.6, 0.5], 0.5, 22);
  return m.vertices();
}

// ---------------------------------------------------------------------------
// Inside the wall: paving, the bell, butter lamps, the rest house and the old pipal.
export function mahankalCourt() {
  const m = villageMesh(true);
  const [x0, z0, x1] = temple.court;
  const a = x0 - 0.4,
    b = x1 + 0.4;
  const tiles = ['#b59c86', '#a98f79', '#bda58f', '#9f8671'];
  m.box((a + b) / 2, 0, (z0 - 0.4 - 0.6) / 2, b - a, court - 0.02, 0.2 - z0, '#8d7a6a');
  for (let i = 0; i * 0.8 < b - a - 0.01; i++)
    for (let j = 0; j * 0.8 < -0.7 - z0; j++)
      m.quad([a + i * 0.8 + 0.02, court, z0 + (j + 1) * 0.8 - 0.02], [Math.min(b, a + (i + 1) * 0.8) - 0.02, court, z0 + (j + 1) * 0.8 - 0.02], [Math.min(b, a + (i + 1) * 0.8) - 0.02, court, z0 + j * 0.8 + 0.02], [a + i * 0.8 + 0.02, court, z0 + j * 0.8 + 0.02], tiles[(i * 7 + j * 3 + ((i * j) % 3)) % 4]);
  // The bell between stone posts.
  const [bx, bz] = [8.4, -4.4];
  for (const s of signs) {
    m.box(bx + s * 0.85, court, bz, 0.3, 2.1, 0.34, '#8f8578');
    m.box(bx + s * 0.85, court, bz, 0.5, 0.24, 0.6, '#a59a8b');
    m.crown(bx + s * 0.85, court + 2.55, bz, 0.13, gold);
  }
  m.box(bx, court + 2.1, bz, 2.3, 0.26, 0.42, wood);
  m.box(bx, court + 2.36, bz, 1.9, 0.12, 0.5, gold);
  turn(m, bx, court + 0.95, bz, 0.52, [[0.16, 0.46, '#c48430'], [0.45, 0.36, '#d9a13a'], [0.25, 0.16, '#c48430'], [0.3, 0.05, gold]], 16);
  m.crown(bx, court + 0.98, bz, 0.1, dark);
  // Tiered butter lamps.
  const [lx, lz] = [-7.6, -3.4];
  for (let k = 0; k < 3; k++) {
    m.box(lx, court + 0.45 + 0.32 * k, lz - 0.16 * k, 1.6 - 0.2 * k, 0.05, 0.34, '#6f4b2c');
    for (let i = 0; i < 8 - k; i++) {
      const x = lx - 0.65 + 0.1 * k + i * 0.185;
      m.box(x, court + 0.5 + 0.32 * k, lz - 0.16 * k, 0.1, 0.05, 0.1, gold);
      m.crown(x, court + 0.6 + 0.32 * k, lz - 0.16 * k, 0.045, '#fff0b0');
    }
  }
  for (const s of signs) m.box(lx + s * 0.75, court, lz - 0.15, 0.08, 1.15, 0.5, '#5a3a24');
  // The rest house along the back: brick, carved openings, a tiled roof.
  const back = z0 - 0.2,
    cx = (x0 + x1) / 2,
    w = b - a;
  m.box(cx, 0, back - 2.5, w, court + 5.6, 5, '#a84a35');
  const at = facade(cx, back, 0);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 2.85;
    arch(m, at, x, court + 0.02, 0.05, 1.7, 2.35, '#4b2c22');
    arch(m, at, x, court + 0.02, 0.065, 1.4, 2.15, i === 3 ? '#8e2320' : '#2b1a17');
    for (const s of signs) m.box(cx + x + s * 0.95, court, back + 0.1, 0.17, 2.5, 0.18, '#5f3827');
    m.box(cx + x, court + 3.3, back + 0.05, 1.35, 1.35, 0.1, '#5f3827');
    m.box(cx + x, court + 3.42, back + 0.11, 1.05, 1.1, 0.06, '#251713');
    for (let k = 0; k < 6; k++) m.box(cx + x - 0.44 + k * 0.176, court + 3.42, back + 0.16, 0.035, 1.1, 0.03, '#7a4b34');
  }
  for (const [y, h, d, c] of [
    [2.6, 0.18, 0.3, '#5f3827'],
    [2.78, 0.1, 0.42, '#d8cdb9'],
    [5.35, 0.2, 0.36, '#5f3827'],
  ] as const)
    m.box(cx, court + y, back + d / 2, w, h, d, c);
  const eave = court + 5.4,
    ridge = court + 7.4;
  for (let i = 0; i < 26; i++) {
    const u = a - 0.3 + (i * (w + 0.6)) / 26,
      v = u + (w + 0.6) / 26;
    const c = ['#97503c', '#8a4734', '#a35a44'][i % 3];
    m.quad([u, eave, back + 1.1], [v, eave, back + 1.1], [v, ridge, back - 2.5], [u, ridge, back - 2.5], c);
    m.quad([v, eave, back - 6.1], [u, eave, back - 6.1], [u, ridge, back - 2.5], [v, ridge, back - 2.5], c);
  }
  m.box(cx, eave - 0.14, back + 1.05, w + 0.6, 0.14, 0.12, wood);
  m.box(cx, ridge - 0.05, back - 2.5, w + 0.6, 0.18, 0.4, '#6f3a2b');
  // Stone ring and small shrines around the foot of the pipal; the tree is its own mesh.
  turn(m, 9.6, court, -16.6, 1.6, [[0.55, 1.55, '#8f8578'], [0.1, 1.62, '#b8ab99'], [0.001, 0.05, '#6b5746']], 16);
  for (const [x, z] of [
    [8.2, -15.2],
    [9.6, -14.75],
  ]) {
    relief(m, facade(x, z, 0), court + 0.5, 0.05, 0.75, '#6b6258', '#9a8f81');
    m.box(x, court, z - 0.05, 0.6, 1.2, 0.18, '#726a60');
    m.crown(x, court + 0.86, z + 0.15, 0.06, '#c8322b');
  }
  return m.vertices();
}

/** Places the whole temple; `pipal` is the big tree that stands behind the pagoda. */
export function addMahankal(put: Put, pipal: () => Float32Array) {
  const { x, z } = mahankalSite;
  put(mahankalPagoda, x + temple.pagoda.x, z + temple.pagoda.z, 14, 0, court, 210);
  put(mahankalFront, x, z, 14, 0, 0, 130);
  put(mahankalHouses, x, z, 32, 0, 0, 170);
  put(mahankalCourt, x, z, 16, 0, 0, 120, x, z - 10);
  put(pipal, x + 9.6, z - 16.6, 12, 0.7, court, 200);
}
