// Special garments and shoes from Pahiran, the Chautari shop. They are built on
// the same body as the studio outfits so mannequins, the studio and the worlds
// all show the same piece. Woven patterns are painted into dense fabric meshes
// with vertex colours; embroidery, borders, sashes and jewellery are geometry.
import type { Look } from './catalog';
import { Model, tone, tau, type Point, type Ring } from './geometry';
import type { GarmentName, ShoeName } from '../pasal/catalog';

const { sin, cos, abs, max, min, floor, hypot, atan2, PI } = Math;
type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
const fract = (v: number) => v - floor(v);
const at4 = (p: Point, r: number): [number, number, number, number] => [p[0], p[1], p[2], r];
const gold = '#e7b24a',
  pearl = '#fff3dc';

export type Spec = {
  men: boolean;
  top: string;
  trim: string;
  collar: string;
  sleeve: number;
  hem: number;
  skirt?: string;
  /** Trouser colour; 'skin' leaves the legs bare below a kachhad. */
  pants?: string;
  /** Sleeves in another colour, such as a blazer or cardigan over the top. */
  sleeveColor?: string;
};

const pahiranSpecs: Partial<Record<GarmentName, Spec>> = {
  'Velvet Coin Set': { men: false, top: '#4a1328', trim: gold, collar: '#4a1328', sleeve: 1.77, hem: 1.777, skirt: '#3a383b' },
  'Phulbutta Shawl Set': { men: false, top: '#2140a8', trim: '#e0508a', collar: '#2140a8', sleeve: 1.77, hem: 1.777, skirt: '#19181d' },
  'Velvet Cholo Set': { men: false, top: '#6b0f22', trim: gold, collar: gold, sleeve: 1.77, hem: 1.777, skirt: '#efe8ea' },
  'Dhaka Wrap Set': { men: false, top: '#f1f3f8', trim: '#2c4f9e', collar: '#2c4f9e', sleeve: 2.67, hem: 1.777, skirt: '#0f5a3e' },
  'Black Daura Suruwal': { men: true, top: '#19181c', trim: '#2a2427', collar: '#19181c', sleeve: 1.77, hem: 1.1, pants: '#19181c' },
  'Dhaka Border Daura': { men: true, top: '#c9ccd2', trim: '#c0262d', collar: '#c0262d', sleeve: 1.77, hem: 1.2, pants: '#c4c7cd' },
  'Taupe Border Daura': { men: true, top: '#7e7471', trim: '#8b1e24', collar: '#8b1e24', sleeve: 1.77, hem: 1.24, pants: '#7a706d' },
  'Linen Daura Set': { men: true, top: '#d8c5a2', trim: '#1d1a1a', collar: '#d8c5a2', sleeve: 1.77, hem: 1.2, pants: '#d2bf9c' },
};

export function special(l: Look) {
  return l.special && l.special !== 'None' ? specs[l.special] : undefined;
}
/** True for garments built from a Gamepal recipe rather than bespoke Pahiran code. */
const recipeFor = (l: Look) => (l.special && l.special !== 'None' ? recipes[l.special as RecipeName] : undefined);

/** Subdivide body rows so painted patterns have enough vertices to read. */
export function dense(rows: Ring[], k: number): Ring[] {
  const out: Ring[] = [];
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const a = rows[i],
        b = rows[i + 1];
      out.push([0, 1, 2, 3, 4].map((c) => (a[c] ?? 0) + ((b[c] ?? 0) - (a[c] ?? 0)) * t) as Ring);
    }
  out.push(rows[rows.length - 1]);
  return out;
}

/** Sleeve rows that follow the arm from the cuff to the shoulder. Row 1 is the cuff. */
export function sleeveRows(arm: Ring[], sleeve: number, r: number, sx: number, s: number): Ring[] {
  const at = (y: number): Ring => {
    let i = 0;
    while (i < arm.length - 2 && arm[i + 1][0] < y) i++;
    const a = arm[i],
      b = arm[i + 1];
    const t = max(0, min(1, (y - a[0]) / (b[0] - a[0])));
    return [0, 1, 2, 3, 4].map((c) => (a[c] ?? 0) + ((b[c] ?? 0) - (a[c] ?? 0)) * t) as Ring;
  };
  const cover = (row: Ring, k = 1.2): Ring => [row[0], row[1] * k + 0.018, row[2] * k + 0.018, row[3], row[4]];
  const start = cover(at(sleeve), 1.25);
  const rows: Ring[] = [[sleeve, 0.04, 0.04, start[3], start[4]], start];
  for (let y = sleeve + 0.08; y < 2.93; y += 0.08) rows.push(cover(at(y)));
  rows.push([2.965, r * 1.26, r * 1.26, 0, sx], [3.069, r * 1.115, r * 1.113, 0, sx - s * 0.03], [3.136, r * 0.82, r * 0.88, 0, sx - s * 0.061], [3.165, 0.034, 0.061, 0, sx - s * 0.129]);
  return rows;
}

// ---------------------------------------------------------------- patterns
type Paint = (x: number, y: number, z: number) => RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
const hash = (a: number, b: number) => fract(sin(a * 127.1 + b * 311.7) * 43758.5453);

/** Woven dhaka: repeating diamonds in rows, read along u and across v. */
function dhaka(base: string, colors: string[]) {
  const b = rgb(base),
    cs = colors.map(rgb);
  return (u: number, v: number): RGB => {
    const cell = floor(u * 1.4);
    const du = abs(fract(u * 1.4) - 0.5),
      dv = abs(fract(v) - 0.5);
    const d = du + dv;
    if (d < 0.16) return cs[(cell + 1) % cs.length];
    if (d < 0.3) return cs[cell % cs.length];
    if (d > 0.44 && d < 0.5) return cs[(cell + 2) % cs.length];
    return b;
  };
}

function paints(name: GarmentName): { top?: Paint; legs?: Paint } {
  const angle = (x: number, z: number) => atan2(x, z) / tau + 0.5;
  switch (name) {
    case 'Phulbutta Shawl Set': {
      // Brocade: lighter blue flowers on a lattice with fine gold threads.
      const base = rgb('#2140a8'), light = rgb('#7fa6f0'), thread = rgb('#d7b45c');
      return {
        top: (x, y, z) => {
          const u = angle(x, z) * 18, v = y * 6;
          const cu = fract(u + 0.5 * (floor(v) % 2)) - 0.5, cv = fract(v) - 0.5;
          const r = hypot(cu, cv * 1.2), petal = 0.28 + 0.09 * cos(5 * atan2(cv, cu));
          if (r < 0.1) return thread;
          if (r < petal) return mix(base, light, 0.85);
          return abs(cu) > 0.47 || abs(cv) > 0.47 ? mix(base, thread, 0.35) : base;
        },
      };
    }
    case 'Dhaka Wrap Set': {
      // White blouse with a blue ogee and dot print.
      const base = rgb('#f1f3f8'), blue = rgb('#2c4f9e'), red = rgb('#c5304a');
      return {
        top: (x, y, z) => {
          const u = angle(x, z) * 16, v = y * 7;
          const cu = fract(u + 0.5 * (floor(v) % 2)) - 0.5, cv = fract(v) - 0.5;
          const drop = hypot(cu * 1.4, cv + 0.12 * cos(cu * PI)) - 0.3;
          if (abs(drop) < 0.07) return blue;
          if (hypot(cu, cv) < 0.07) return red;
          return base;
        },
      };
    }
    case 'Black Daura Suruwal': {
      // Fine red and white dashes in vertical rows.
      const base = rgb('#19181c'), red = rgb('#c63a3a'), white = rgb('#e8e4dc');
      const dots: Paint = (x, y, z) => {
        const u = angle(x, z) * 34, v = y * 7;
        const cu = fract(u) - 0.5, cv = fract(v + 0.5 * (floor(u) % 2)) - 0.5;
        if (abs(cu) < 0.16 && abs(cv) < 0.2) return floor(u) % 3 === 0 ? white : red;
        return base;
      };
      return { top: dots, legs: dots };
    }
    case 'Linen Daura Set': {
      // Slubbed natural linen.
      const base = rgb('#d8c5a2');
      const slub: Paint = (x, y, z) => {
        const n = hash(floor(y * 60), floor(angle(x, z) * 90));
        return mix(base, n > 0.5 ? rgb('#e6d6b8') : rgb('#c7b28c'), 0.35 * abs(n - 0.5) * 2);
      };
      return { top: slub, legs: slub };
    }
    case 'Dhaka Border Daura':
    case 'Taupe Border Daura': {
      const base = rgb(specs[name].top);
      const weave: Paint = (x, y, z) => mix(base, rgb('#ffffff'), 0.05 * hash(floor(y * 50), floor(angle(x, z) * 70)));
      return { top: weave, legs: weave };
    }
    case 'Velvet Cholo Set': {
      // Velvet sheen and sparse gold dots on the cholo.
      const base = rgb('#6b0f22'), dot = rgb(gold);
      return {
        top: (x, y, z) => {
          const u = angle(x, z) * 22, v = y * 8;
          const cu = fract(u + 0.5 * (floor(v) % 2)) - 0.5, cv = fract(v) - 0.5;
          return hypot(cu, cv) < 0.1 ? dot : base;
        },
      };
    }
    default:
      return {};
  }
}

/** Recolour a range of already-built vertices with a pattern. */
function repaint(m: Model, [first, end]: [number, number], paint: Paint) {
  const v = m.vertices;
  for (let i = first; i < end; i++) {
    const k = i * 11;
    const [r, g, b] = paint(v[k], v[k + 1] / m.height, v[k + 2]);
    v[k + 6] = r;
    v[k + 7] = g;
    v[k + 8] = b;
  }
}

// ---------------------------------------------------------------- shapes
export type Fit = {
  bulk: number;
  hip: number;
  mid: number;
  depth: number;
  chest: number;
  male: boolean;
  skin: string;
  suit: Ring[];
};
export type Ranges = { suit: [number, number]; sleeves: [number, number][]; legs: [number, number][] };

/** Radius of the torso surface at height y, in direction a (0 faces front). */
function torso(fit: Fit, y: number, a: number, out = 0): Point {
  const rows = fit.suit;
  let i = 1;
  while (i < rows.length - 2 && rows[i + 1][0] < y) i++;
  const lo = rows[i],
    hi = rows[i + 1];
  const t = max(0, min(1, (y - lo[0]) / (hi[0] - lo[0] || 1)));
  const w = lo[1] + (hi[1] - lo[1]) * t + out,
    d = lo[2] + (hi[2] - lo[2]) * t + out,
    z = (lo[3] ?? 0) + ((hi[3] ?? 0) - (lo[3] ?? 0)) * t;
  return [w * sin(a), y, z + d * cos(a)];
}

/** A flat band laid along a path on the body, coloured along its length. */
function ribbon(
  m: Model,
  path: Point[],
  width: number,
  color: string | ((u: number, side: number) => RGB),
  lift = 0.012,
  gloss = 0.2,
) {
  const pts: Point[] = [];
  const steps = path.length > 20 ? 1 : m.compact ? 3 : 8;
  for (let i = 0; i < path.length - 1; i++)
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      pts.push([0, 1, 2].map((c) => path[i][c] + (path[i + 1][c] - path[i][c]) * t) as Point);
    }
  pts.push(path[path.length - 1]);
  let along = 0;
  const lengths = pts.map((p, i) => (along += i ? hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) : 0));
  const frames = pts.map((p, i) => {
    const a = pts[max(0, i - 1)],
      b = pts[min(pts.length - 1, i + 1)];
    const tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
    const out = [p[0], 0, p[2]];
    const ol = hypot(out[0], out[2]) || 1;
    const n: Point = [out[0] / ol, 0, out[2] / ol];
    // side = tangent x normal
    let sx = ty * n[2] - tz * n[1], sy = tz * n[0] - tx * n[2], sz = tx * n[1] - ty * n[0];
    const sl = hypot(sx, sy, sz) || 1;
    sx /= sl; sy /= sl; sz /= sl;
    return { n, s: [sx, sy, sz] as Point };
  });
  const corners: [number, number][] = [
    [-1, 1],
    [1, 1],
    [1, -0.4],
    [-1, -0.4],
  ];
  const solid = typeof color === 'string' ? color : '#ffffff';
  m.surface(
    solid,
    pts.length - 1,
    (a, j) => {
      const k = Math.round((a / tau) * 4) % 4;
      const [cs, cn] = corners[k];
      const { n, s } = frames[j],
        p = pts[j];
      return [0, 1, 2].map((c) => p[c] + n[c] * lift * (1 + cn) + s[c] * cs * width * 0.5) as Point;
    },
    4,
    gloss,
    typeof color === 'string' ? undefined : (_, a, j) => color(lengths[j], Math.round((a / tau) * 4) % 4 < 2 ? 1 : -1),
  );
}

/** A patterned ring band around a body part (hems, cuffs, sashes). */
function band(m: Model, rows: Ring[], paint: (u: number, y: number) => RGB, n = 96, gloss = 0.14) {
  // Subdivide by height so woven rows have enough vertices to read.
  const step = m.compact ? 0.1 : 0.03;
  const r: Ring[] = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const k = max(1, Math.ceil(abs(rows[i + 1][0] - rows[i][0]) / step));
    r.push(...dense([rows[i], rows[i + 1]], k).slice(0, -1));
  }
  r.push(rows[rows.length - 1]);
  m.surface(
    '#ffffff',
    r.length - 1,
    (a, i) => {
      const [y, w, d, z = 0, x = 0] = r[i];
      return [x + w * sin(a), y, z + d * cos(a)];
    },
    m.compact ? max(48, n / 2) : n,
    gloss,
    (p, a) => paint(a / tau, p[1]),
  );
}

/** A loop of beads hanging from the neck, lowest at the front. */
function strand(m: Model, fit: Fit, color: string | ((i: number) => string), count: number, drop: number, bead: number, top = 3.12) {
  for (let i = 0; i < count; i++) {
    const a = -PI + (tau * (i + 0.5)) / count;
    const front = (1 + cos(a)) / 2;
    const y = top - drop * front * front;
    const p = torso(fit, y, a, bead * 0.9 + 0.02);
    m.ball(typeof color === 'string' ? color : color(i), p[0], p[1], p[2], bead, bead, bead, 0, m.compact || bead < 0.03 ? 6 : 8, 0.35);
  }
}

/** A drape over the shoulders and torso, between a neckline and a hem. */
function drape(
  m: Model,
  fit: Fit,
  color: string,
  top: (a: number) => number,
  hem: (a: number) => number,
  out = 0.06,
  gloss = 0.3,
  tint?: (a: number, row: number) => RGB | undefined,
) {
  const rows = m.compact ? 10 : 26;
  const base = rgb(color);
  m.surface(
    color,
    rows,
    (a, j) => {
      const y = hem(a) + ((top(a) - hem(a)) * j) / rows;
      return torso(fit, y, a, out + 0.012 * (1 - j / rows));
    },
    m.compact ? 56 : 112,
    gloss,
    tint ? (_, a, j) => tint(a, j / rows) ?? base : undefined,
  );
}

/** A five-petal embroidered flower facing out from the body. */
function flower(m: Model, fit: Fit, y: number, a: number, size: number, petal: string, heart: string, out: number) {
  const c = torso(fit, y, a, out);
  const n: Point = [sin(a), 0, cos(a)],
    side: Point = [cos(a), 0, -sin(a)];
  for (let i = 0; i < 5; i++) {
    const t = (tau * i) / 5 + 0.3;
    const dx = cos(t) * size, dy = sin(t) * size;
    m.ball(petal, c[0] + side[0] * dx + n[0] * 0.01, c[1] + dy, c[2] + side[2] * dx + n[2] * 0.01, size * 0.62, size * 0.62, size * 0.62, 0, 6, 0.3);
  }
  m.ball(heart, c[0] + n[0] * 0.03, c[1], c[2] + n[2] * 0.03, size * 0.45, size * 0.45, size * 0.45, 0, 8, 0.35);
  // Two leaves.
  for (const k of [-1, 1]) {
    const lx = cos(a) * k * size * 1.9, lz = -sin(a) * k * size * 1.9;
    m.stroke('#3d8a3a', [
      [c[0] + side[0] * k * size * 0.9 + n[0] * 0.005, c[1] - size * 0.8, c[2] + side[2] * k * size * 0.9 + n[2] * 0.005, size * 0.12],
      [c[0] + lx * 0.8 + n[0] * 0.01, c[1] - size * 1.4, c[2] + lz * 0.8 + n[2] * 0.01, size * 0.3],
      [c[0] + lx + n[0] * 0.005, c[1] - size * 1.9, c[2] + lz + n[2] * 0.005, size * 0.08],
    ], 6, 0.2);
  }
}

// The overlapping front edge of a wrap garment: collar, across the chest,
// then down the side to the hem.
function wrapEdge(fit: Fit, hem: number, curve: 'straight' | 'curved', top = 3.2): Point[] {
  const pts: Point[] = [];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  for (let y = top; y > hem + 0.015; y -= 0.035) {
    let a: number;
    if (curve === 'straight') a = -0.62 + 1.7 * smooth(min(1, (top - y) / 0.85));
    else {
      // Across the chest, back toward the centre at the waist, then out to the side seam.
      const t = min(1, (top - y) / 0.6);
      a = -0.62 + 1.2 * smooth(t) - 0.12 * smooth(max(0, min(1, (2.6 - y) / 0.4))) + 0.5 * smooth(max(0, min(1, (2.25 - y) / 0.45)));
    }
    pts.push(torso(fit, y, a, 0.004));
  }
  pts.push(torso(fit, hem + 0.015, pts.length ? atan2(pts[pts.length - 1][0], pts[pts.length - 1][2]) : 1, 0.004));
  return pts;
}

/** Garment details drawn after the body. */
export function dress(m: Model, l: Look, sp: Spec, fit: Fit, ranges: Ranges) {
  const recipe = recipeFor(l);
  if (recipe) return cook(m, recipe, sp, fit, ranges);
  const name = l.special as GarmentName;
  const { bulk, hip, depth } = fit;
  const p = paints(name);
  if (p.top) {
    repaint(m, ranges.suit, p.top);
    for (const r of ranges.sleeves) repaint(m, r, p.top);
  }
  if (p.legs) for (const r of ranges.legs) repaint(m, r, p.legs);

  // ---------------- women: skirt
  if (sp.skirt) {
    const w = 0.728 * bulk;
    const profile = skirtProfile(fit);
    const skirtPaint = skirtPattern(name, sp.skirt);
    m.rings(sp.skirt, [[0.33, 0.001, 0.001], [0.33, w - 0.002, 0.55 * bulk - 0.002]], 48);
    band(m, profile, skirtPaint, m.compact ? 64 : name === 'Phulbutta Shawl Set' ? 120 : 160, name === 'Velvet Cholo Set' ? 0.12 : 0.1);
    // Front overlap of the wrap, with the hem lifting slightly at the opening.
    const edge: Point[] = [];
    for (let i = 0; i <= 8; i++) edge.push(onProfile(profile, 0.34 + (i / 8) * 1.66, 0.55, 0.006));
    const edgeColor = name === 'Velvet Cholo Set' ? '#b5172b' : name === 'Dhaka Wrap Set' ? '#0a4630' : tone(sp.skirt, 0.7);
    m.stroke(edgeColor, edge.map(([x, y, z]) => [x, y, z, name === 'Velvet Cholo Set' ? 0.03 : 0.012]), 6);
    if (!m.compact) skirtMotifs(m, name, w, bulk);
  }

  // ---------------- women: tops, shawls and jewellery
  if (name === 'Velvet Coin Set') {
    // Velvet shawl over the right shoulder, falling to the left hip.
    const neckline = (a: number) => 3.2 - 0.5 * max(0, cos(a)) ** 3;
    const hem = (a: number) => 1.86 - 0.42 * sin(a + 0.35);
    drape(m, fit, '#5a0f2a', neckline, hem, 0.055, 0.32, (a, row) =>
      !m.compact && hash(floor(a * 30), floor(row * 24)) > 0.93 ? rgb(gold) : undefined,
    );
    const border: Point[] = [];
    for (let i = 0; i <= 36; i++) {
      const a = -PI + (tau * i) / 36;
      border.push(torso(fit, hem(a) + 0.03, a, 0.075));
    }
    ribbon(m, border, 0.07, (u) => (fract(u * 9) < 0.5 ? rgb(gold) : rgb('#c8902f')), 0.006, 0.45);
    if (!m.compact)
      for (let i = 0; i < 44; i++) {
        const a = -PI + (tau * (i + 0.5)) / 44;
        const q = torso(fit, hem(a) - 0.035, a, 0.085);
        m.ball(gold, q[0], q[1], q[2], 0.028, 0.028, 0.028, 0, 8, 0.6);
      }
    const front: Point[] = [];
    for (let i = 0; i <= 10; i++) front.push(torso(fit, neckline(0.15) - i * 0.13, 0.15 + i * 0.05, 0.075));
    ribbon(m, front, 0.05, gold, 0.006, 0.45);
    strand(m, fit, (i) => (i % 3 === 0 ? gold : '#1d7a45'), m.compact ? 22 : 40, 0.5, 0.03);
    strand(m, fit, (i) => (i % 2 ? gold : '#b02a2a'), m.compact ? 18 : 30, 0.32, 0.026, 3.15);
    if (!m.compact)
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.16;
        const q = torso(fit, 2.68 + abs(i - 3) * 0.035, a, 0.11);
        m.ball(gold, q[0], q[1], q[2], 0.045, 0.045, 0.016, 0, 12, 0.6);
      }
  }
  if (name === 'Phulbutta Shawl Set') {
    const neckline = (a: number) => 3.2 - 0.62 * max(0, cos(a)) ** 4;
    const hem = (a: number) => 1.78 + 0.1 * sin(a);
    drape(m, fit, '#a3101c', neckline, hem, 0.06, 0.32);
    // Scalloped embroidered hem.
    const scallop: Point[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = -PI + (tau * i) / 96;
      scallop.push(torso(fit, hem(a) + 0.03 + 0.03 * abs(sin(a * 12)), a, 0.078));
    }
    ribbon(m, scallop, 0.04, '#f0b52a', 0.006, 0.4);
    const front: Point[] = [];
    for (let i = 0; i <= 10; i++) front.push(torso(fit, 3.06 - i * 0.12, -0.32 + i * 0.03, 0.078));
    ribbon(m, front, 0.04, '#f0b52a', 0.006, 0.4);
    const blooms: [number, number, number, string][] = m.compact
      ? [[2.5, 0.35, 0.09, '#f2c12e'], [2.1, -0.4, 0.09, '#d8232f'], [2.4, PI, 0.1, '#f2c12e']]
      : [
          [2.62, 0.45, 0.085, '#f2c12e'], [2.25, -0.25, 0.08, '#d8232f'], [1.98, 0.6, 0.075, '#f2c12e'],
          [2.42, -0.75, 0.08, '#f2c12e'], [2.05, -1.05, 0.07, '#d8232f'], [2.7, 1.25, 0.07, '#d8232f'],
          [2.2, 1.45, 0.08, '#f2c12e'], [2.55, PI, 0.09, '#f2c12e'], [2.1, PI - 0.6, 0.08, '#d8232f'],
          [2.1, -PI + 0.6, 0.08, '#d8232f'], [2.6, -1.6, 0.075, '#d8232f'], [1.95, 0.05, 0.07, '#d8232f'],
        ];
    for (const [y, a, s, c] of blooms) flower(m, fit, y, a, s, c, c === '#f2c12e' ? '#d8232f' : '#f2c12e', 0.075);
    strand(m, fit, '#e9774a', m.compact ? 16 : 26, 0.36, 0.045, 3.14);
    for (let k = 0; k < 3; k++) strand(m, fit, '#1f8a43', m.compact ? 24 : 46, 0.5 + k * 0.05, 0.02, 3.13);
  }
  if (name === 'Velvet Cholo Set') {
    // Gold embroidered wrap edge, neckline and patuka.
    ribbon(m, wrapEdge(fit, 2.35, 'straight'), 0.08, (u) => (fract(u * 14) < 0.5 ? rgb(gold) : rgb('#f7d27e')), 0.008, 0.5);
    const neck: Point[] = [];
    for (let i = 0; i <= 24; i++) neck.push(torso(fit, 3.1 + 0.05 * cos(-PI + (tau * i) / 24), -PI + (tau * i) / 24, 0.01));
    ribbon(m, neck, 0.06, gold, 0.006, 0.5);
    band(m, [[1.86, hip + 0.105, 0.41 * bulk], [2.0, hip + 0.085, 0.4 * bulk], [2.14, fit.mid + 0.07, depth + 0.07]], (u, y) =>
      y < 1.89 || abs(fract(u * 24) - 0.5) < 0.02 ? rgb('#e9e4da') : rgb('#f7f4ee'), 96, 0.1);
    m.stroke('#f7f4ee', [[-hip * 0.8, 2.0, 0.3, 0.06], [-hip * 0.86, 1.7, 0.34, 0.07], [-hip * 0.8, 1.35, 0.38, 0.05]], 8);
    strand(m, fit, (i) => (i % 2 ? '#dcdcdc' : '#bfbfbf'), m.compact ? 16 : 26, 0.46, 0.045, 3.12);
    strand(m, fit, '#f2c21c', m.compact ? 30 : 64, 0.34, 0.02, 3.14);
    strand(m, fit, (i) => (i % 5 ? '#1e7a3f' : gold), m.compact ? 26 : 56, 0.62, 0.018, 3.12);
  }
  if (name === 'Dhaka Wrap Set') {
    strand(m, fit, (i) => (i % 6 === 0 ? gold : '#1f8a43'), m.compact ? 26 : 60, 0.62, 0.022, 3.14);
    strand(m, fit, (i) => (i % 6 === 3 ? gold : '#2aa055'), m.compact ? 24 : 54, 0.48, 0.02, 3.15);
  }

  // ---------------- men
  if (sp.men) {
    const hem = sp.hem;
    const curve = name === 'Taupe Border Daura' ? 'curved' : 'straight';
    const edge = wrapEdge(fit, hem, curve);
    if (name === 'Dhaka Border Daura' || name === 'Taupe Border Daura') {
      const weave = borderWeave(name);
      ribbon(m, edge, 0.085, (u, side) => weave(u * 22, side > 0 ? 0.3 : 0.7), 0.008, 0.2);
      const hemRows: Ring[] = [
        [hem - 0.005, hip + 0.06, 0.37 * bulk],
        [hem + 0.09, hip + 0.058, 0.368 * bulk],
      ];
      band(m, hemRows, (u, y) => weave(u * 60, (y - hem) * 10), 128, 0.2);
      const collar: Ring[] = [
        [3.14, 0.262, 0.255],
        [3.3, 0.222, 0.218],
      ];
      band(m, collar, (u, y) => weave(u * 24, (y - 3.14) * 6), 96, 0.2);
    } else if (name === 'Linen Daura Set') {
      m.stroke('#1d1a1a', edge.map(([x, y, z]) => [x, y, z + 0.004, 0.012]), 6);
      m.rings('#1d1a1a', [[hem, hip + 0.06, 0.372 * bulk], [hem + 0.025, hip + 0.06, 0.372 * bulk]], 48);
      m.rings('#d8c5a2', [[3.13, 0.26, 0.254], [3.3, 0.222, 0.218]], 48);
      m.rings('#1d1a1a', [[3.29, 0.224, 0.22], [3.31, 0.222, 0.218]], 48);
      // Tie closures at the chest and the side seam.
      for (const [y, a] of [[2.62, 0.78], [2.15, 1.08], [1.75, 1.08]] as const) {
        const q = torso(fit, y, a, 0.02);
        m.ball('#d0bd99', q[0], q[1], q[2], 0.03, 0.03, 0.03, 0, 8);
        m.stroke('#d0bd99', [[q[0], q[1], q[2], 0.012], [q[0] + 0.04, q[1] - 0.16, q[2] + 0.04, 0.012]], 6);
        m.stroke('#d0bd99', [[q[0], q[1], q[2], 0.012], [q[0] + 0.09, q[1] - 0.12, q[2] + 0.02, 0.012]], 6);
      }
    } else if (name === 'Black Daura Suruwal') {
      m.stroke('#3a2c30', edge.map(([x, y, z]) => [x, y, z + 0.004, 0.012]), 6);
      // White patuka with a red edge, tied at the side.
      band(m, [[1.8, hip + 0.12, 0.42 * bulk], [1.97, hip + 0.1, 0.41 * bulk], [2.18, fit.mid + 0.09, depth + 0.08]], (u, y) =>
        y < 1.86 ? rgb('#b3192b') : abs(fract(u * 20) - 0.5) < 0.03 ? rgb('#e6e1d8') : rgb('#f6f3ee'), 112, 0.1);
      m.stroke('#f6f3ee', [[hip * 0.85, 1.95, 0.32, 0.065], [hip * 0.95, 1.7, 0.33, 0.07], [hip * 0.9, 1.42, 0.35, 0.05]], 8);
      m.stroke('#b3192b', [[hip * 0.9, 1.44, 0.355, 0.052], [hip * 0.88, 1.36, 0.36, 0.045]], 6);
      strand(m, fit, (i) => (i % 9 === 0 ? '#e8b24a' : '#b51d2a'), m.compact ? 30 : 70, 0.85, 0.028, 3.15);
    }
  }
}

function borderWeave(name: GarmentName) {
  return name === 'Dhaka Border Daura'
    ? dhaka('#c0262d', ['#f08a24', '#1f4a3c', '#f2e6d6', '#151515'])
    : dhaka('#8b1e24', ['#1f6b3a', '#e88a2a', '#f2c84b', '#8b1e24']);
}

/** Sleeve-end trim around the cuff row. Called while the arm is built so it moves with the arm. */
export function cuff(m: Model, l: Look, [y, w, d, z = 0, x = 0]: Ring) {
  const recipe = recipeFor(l);
  if (recipe) return recipe.cuff && trimRing(m, recipe.cuff, [y, w, d, z, x], 0.1);
  const name = l.special as GarmentName;
  const ring = (h: number, k: number, c: string, gloss = 0.2) =>
    m.rings(c, [[y - 0.01, w * k, d * k, z, x], [y + h, w * k, d * k, z, x]], 32, gloss);
  if (name === 'Dhaka Border Daura' || name === 'Taupe Border Daura') {
    const weave = borderWeave(name);
    band(m, [[y - 0.01, w * 1.05, d * 1.05, z, x], [y + 0.11, w * 1.05, d * 1.05, z, x]], (u, v) => weave(u * 18, (v - y) * 9), 64, 0.2);
  } else if (name === 'Linen Daura Set') ring(0.03, 1.04, '#1d1a1a');
  else if (name === 'Phulbutta Shawl Set') {
    ring(0.13, 1.05, '#e0508a', 0.25);
    m.rings(gold, [[y + 0.12, w * 1.06, d * 1.06, z, x], [y + 0.145, w * 1.06, d * 1.06, z, x]], 32, 0.5);
  } else if (name === 'Velvet Cholo Set' || name === 'Velvet Coin Set') ring(0.08, 1.05, gold, 0.5);
  else if (name === 'Dhaka Wrap Set') ring(0.04, 1.02, '#2c4f9e');
}

/** Trouser-hem trim. Called while the leg is built so it moves with the leg. */
export function ankle(m: Model, l: Look, x: number, leg: number) {
  const recipe = recipeFor(l);
  if (recipe) return recipe.ankle && trimRing(m, recipe.ankle, [0.15, leg * 0.81, 0.19, 0, x], 0.1);
  const name = l.special as GarmentName;
  if (name === 'Dhaka Border Daura' || name === 'Taupe Border Daura') {
    const weave = borderWeave(name);
    band(m, [[0.15, leg * 0.81, 0.19, 0, x], [0.26, leg * 0.81, 0.19, 0, x]], (u, y) => weave(u * 16, (y - 0.15) * 10), 64, 0.2);
  } else if (name === 'Linen Daura Set') {
    m.rings('#1d1a1a', [[0.145, leg * 0.81, 0.186, 0, x], [0.17, leg * 0.81, 0.186, 0, x]], 32);
  }
}

function skirtPattern(name: GarmentName, base: string): (u: number, y: number) => RGB {
  const b = rgb(base);
  switch (name) {
    case 'Velvet Coin Set': {
      const line = rgb('#a8955f'), dark = rgb('#1f1d22');
      return (u, y) => {
        if (y < 0.42) return fract(u * 64) < 0.5 ? rgb(gold) : rgb('#7a6436');
        const cu = fract(u * 24), cy = fract(y * 4.2);
        if (cu < 0.07 || cy < 0.07) return line;
        if ((cu > 0.47 && cu < 0.53) || (cy > 0.47 && cy < 0.53)) return dark;
        return (floor(u * 24) + floor(y * 4.2)) % 2 ? b : mix(b, dark, 0.35);
      };
    }
    case 'Phulbutta Shawl Set': {
      const speck = rgb('#3a3742');
      return (u, y) => {
        if (y < 0.37) return fract(u * 48) < 0.5 ? rgb('#d8232f') : rgb('#f2c12e');
        return hash(floor(u * 160), floor(y * 40)) > 0.82 ? speck : b;
      };
    }
    case 'Velvet Cholo Set': {
      const red = rgb('#c8283d'), leaf = rgb('#6b8a6e'), border = rgb('#b5172b');
      return (u, y) => {
        if (y < 0.43) return y > 0.4 ? rgb('#efe8ea') : border;
        const cu = fract(u * 20 + 0.5 * (floor(y * 6.5) % 2)) - 0.5, cy = fract(y * 6.5) - 0.5;
        const r = hypot(cu, cy * 0.9);
        const rose = 0.26 + 0.07 * cos(5 * atan2(cy, cu));
        if (r < rose * 0.45) return mix(red, rgb('#7d1020'), 0.5);
        if (r < rose) return red;
        if (abs(abs(cu) - 0.36) < 0.06 && abs(cy) < 0.2) return leaf;
        return b;
      };
    }
    case 'Dhaka Wrap Set': {
      const yellow = rgb('#f2c418'), red = rgb('#d02a2a'), green = rgb('#0f5a3e');
      const weave = dhaka('#f2c418', ['#d02a2a', '#1b6b44', '#d02a2a', '#2c3a8c']);
      return (u, y) => {
        if (y < 0.64) return weave(u * 70, (y - 0.33) * 6.5);
        if (y < 0.67) return green;
        if (y < 0.7) return red;
        if (y < 0.73) return yellow;
        if (y < 0.76) return fract(u * 60) < 0.5 ? red : green;
        if (y < 0.78) return yellow;
        return b;
      };
    }
    default:
      return () => b;
  }
}

/** Raised hem embroidery, studio and mannequin detail only. */
function skirtMotifs(m: Model, name: GarmentName, w: number, bulk: number) {
  const at = (u: number, y: number, out = 0.012): Point => {
    const t = (y - 0.33) / 0.28;
    const width = w + (w * 0.943 - w) * t + out,
      d = 0.55 * bulk + (0.512 * bulk - 0.55 * bulk) * t + out;
    return [width * sin(u * tau), y, d * cos(u * tau)];
  };
  if (name === 'Phulbutta Shawl Set') {
    // Stylised birds and flowering plants around the hem.
    for (let i = 0; i < 14; i++) {
      const u = i / 14;
      const base = at(u, 0.4),
        tip = at(u, 0.58);
      m.stroke('#2f8a3c', [at4(base, 0.012), at4(at(u + 0.006, 0.5), 0.012), at4(tip, 0.01)], 6);
      for (const [du, dy, c] of [[-0.012, 0.5, '#d8232f'], [0.012, 0.47, '#f2c12e'], [0, 0.6, '#d8232f']] as const) {
        const q = at(u + du, dy, 0.02);
        m.ball(c, q[0], q[1], q[2], 0.03, 0.03, 0.03, 0, 8, 0.3);
      }
      const wing = at(u + 0.035, 0.46, 0.015);
      m.ball(i % 2 ? '#d8232f' : '#f08a24', wing[0], wing[1], wing[2], 0.05, 0.028, 0.05, 0.4, 10, 0.3);
      const head = at(u + 0.05, 0.5, 0.018);
      m.ball('#2f8a3c', head[0], head[1], head[2], 0.02, 0.02, 0.02, 0, 8);
    }
  }
  if (name === 'Velvet Coin Set') {
    // Gold paisleys above the woven hem.
    for (let i = 0; i < 18; i++) {
      const u = i / 18;
      const a = at(u, 0.52, 0.012),
        b = at(u + 0.012, 0.6, 0.012),
        c = at(u + 0.02, 0.56, 0.012);
      m.stroke(gold, [at4(a, 0.03), at4(b, 0.022), at4(c, 0.008)], 6, 0.6);
    }
  }
}

/** Headpieces, worn in head-local coordinates after the head is built. */
export function crown(m: Model, l: Look, temple: number, mannequin: boolean) {
  const name = l.special as GarmentName;
  const recipe = recipeFor(l);
  // Width and depth of the head at height y: the smooth display head, or over hair.
  const egg = temple * 0.86 * 0.92;
  const width = (y: number) => (mannequin ? egg * Math.sqrt(max(0, 1 - ((y + 0.06) / 0.8) ** 2)) + 0.012 : temple + 0.11);
  const depth = (y: number) => width(y) + (mannequin ? 0.08 : 0.1);
  if (name === 'Velvet Coin Set' || name === 'Velvet Cholo Set' || recipe?.head === 'band') {
    const y = 0.36;
    m.rings(gold, [[y, width(y), depth(y)], [y + 0.055, width(y + 0.055), depth(y + 0.055)]], 48, 0.55);
    const f = depth(y) + 0.02;
    m.ball(name === 'Velvet Cholo Set' ? '#c0242e' : '#1d7a45', 0, y + 0.13, f - 0.02, 0.07, 0.09, 0.03, 0, 12, 0.5);
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.13;
      m.ball(gold, width(y) * sin(a) * 1.02, y - 0.04, depth(y) * cos(a) + 0.01, 0.022, 0.035, 0.012, 0, 8, 0.6);
    }
    if (name === 'Velvet Cholo Set')
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.22, h = y + 0.1 + (2 - abs(i - 2)) * 0.05;
        m.ball(gold, width(h) * sin(a), h, depth(h) * cos(a), 0.04, 0.07, 0.015, 0, 10, 0.6);
      }
  }
  if (name === 'Dhaka Wrap Set') {
    // A dotted headscarf tied at the back, over the crown of the head.
    const rows = m.compact ? 6 : 14;
    m.surface(
      '#1a1a22',
      rows,
      (a, j) => {
        const y = 0.22 + (0.6 * j) / rows;
        const k = mannequin ? 1.02 : 1;
        return [width(y) * k * sin(a), y - 0.06 * max(0, -cos(a)), depth(y) * k * cos(a)];
      },
      m.compact ? 32 : 72,
      0.15,
      (p, a, j) =>
        !m.compact && hash(floor(a * 18), j * 3) > 0.8 ? rgb(['#e8c331', '#d83a3a', '#3aa0d8', '#3ab04a'][floor(hash(j, a) * 4)]) : rgb('#1a1a22'),
    );
    const b = -depth(0.35) - 0.04;
    m.ball('#1a1a22', 0, 0.35, b, 0.1, 0.08, 0.07);
    m.stroke('#1a1a22', [[0, 0.33, b - 0.03, 0.05], [0.06, 0.12, b - 0.08, 0.045], [0.04, -0.05, b - 0.05, 0.02]], 6);
  }
  if (recipe?.head === 'fur') {
    // A fur hat with a gold brocade crown.
    m.rings('#7a5232', [[0.2, width(0.2) + 0.12, depth(0.2) + 0.12], [0.38, width(0.38) + 0.2, depth(0.38) + 0.2], [0.62, width(0.62) + 0.17, depth(0.62) + 0.17], [0.72, width(0.72) + 0.05, depth(0.72) + 0.05]], 40, 0.05);
    m.rings('#d9a84a', [[0.7, width(0.7) + 0.02, depth(0.7) + 0.02], [0.98, width(0.98) * 0.6 + 0.05, depth(0.98) * 0.6 + 0.05], [1.04, 0.01, 0.01]], 32, 0.5);
    if (!m.compact) for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24;
      m.ball('#8c6440', (width(0.4) + 0.21) * sin(a), 0.4 + 0.12 * hash(i, 3), (depth(0.4) + 0.21) * cos(a), 0.07, 0.09, 0.07, 0, 6);
    }
  }
  if (recipe?.head === 'crown') {
    // A red velvet crown: a flared drum banded and studded in gold.
    m.rings('#a01226', [[0.42, width(0.42) + 0.04, depth(0.42) + 0.04], [0.98, width(0.42) + 0.13, depth(0.42) + 0.13], [1.0, width(0.42) + 0.1, depth(0.42) + 0.1], [1.04, 0.01, 0.01]], 48, 0.2);
    for (const y of [0.44, 0.7, 0.96]) m.rings(gold, [[y, width(0.42) + 0.06 + (y - 0.42) * 0.16, depth(0.42) + 0.06 + (y - 0.42) * 0.16], [y + 0.04, width(0.42) + 0.06 + (y - 0.38) * 0.16, depth(0.42) + 0.06 + (y - 0.38) * 0.16]], 48, 0.6);
    if (!m.compact)
      for (let i = 0; i < 16; i++) {
        const a = (tau * i) / 16, r = width(0.42) + 0.12;
        m.ball(i % 2 ? gold : '#f4f0e8', r * sin(a), 0.83, (r + 0.04) * cos(a), 0.03, 0.04, 0.02, 0, 8, 0.6);
      }
    m.ball('#d8232f', width(0.5) + 0.12, 0.62, 0.1, 0.07, 0.07, 0.05, 0, 10, 0.3);
  }
  if (recipe?.head === 'cap') {
    // A tall embroidered cap in red and blue.
    m.rings('#a3142a', [[0.42, width(0.42) + 0.04, depth(0.42) + 0.04], [0.9, width(0.42) + 0.0, depth(0.42) + 0.0], [1.08, width(0.42) * 0.55, depth(0.42) * 0.55], [1.12, 0.01, 0.01]], 48, 0.25);
    band(m, [[0.42, width(0.42) + 0.05, depth(0.42) + 0.05], [0.56, width(0.42) + 0.05, depth(0.42) + 0.05]], (u, v) => blueSilver(u * 30, (v - 0.42) * 7), 64, 0.3);
    if (!m.compact)
      for (let i = 0; i < 30; i++) {
        const a = (tau * i) / 30, y = 0.62 + 0.4 * hash(i, 5), r = width(0.42) * (1 - (y - 0.42) * 0.5) + 0.02;
        m.ball(i % 3 ? '#eef0f6' : '#3a5ccc', r * sin(a), y, (r + 0.04) * cos(a), 0.018, 0.018, 0.01, 0, 6, 0.5);
      }
  }
  if (recipe?.head === 'fox') {
    // A full fur hat, as worn in the high Himalaya.
    m.rings('#d9b47a', [[0.18, width(0.18) + 0.16, depth(0.18) + 0.16], [0.5, width(0.5) + 0.24, depth(0.5) + 0.24], [0.9, width(0.7) + 0.2, depth(0.7) + 0.2], [1.12, width(0.7) * 0.7, depth(0.7) * 0.7], [1.18, 0.01, 0.01]], 40, 0.04);
    if (!m.compact)
      for (let i = 0; i < 40; i++) {
        const a = (tau * i) / 40, y = 0.2 + 0.9 * hash(i, 9), r = width(min(0.7, y)) + 0.18;
        m.ball(hash(i, 2) > 0.5 ? '#e6c890' : '#c99c5e', r * sin(a), y, (r + 0.06) * cos(a), 0.08, 0.1, 0.08, 0, 6, 0.04);
      }
  }
  if (recipe?.head === 'flower') {
    const y = 0.42;
    m.ball('#d8232f', width(y) + 0.02, y, -0.1, 0.08, 0.08, 0.06, 0, 10, 0.3);
    m.ball('#f2c12e', width(y) + 0.07, y, -0.1, 0.03, 0.03, 0.03);
  }
  if (name === 'Black Daura Suruwal' && l.hat === 'Topi') {
    m.ball(gold, 0.1, 1.08, temple + 0.12, 0.05, 0.05, 0.015, 0, 10, 0.7);
    m.ball('#c03030', 0.1, 1.08, temple + 0.135, 0.02, 0.02, 0.008);
  }
}

// ---------------------------------------------------------------- shoes
/** One shoe at x. Replaces the default trainer when Look.shoes is set. */
export function shoe(m: Model, kind: ShoeName, x: number, boot: number, skin: string, side: number) {
  // An empty skin draws the pair on its own, for the shoe table.
  const cz = 0.117;
  const sole = (color: string, top: number, width = 1.03) =>
    m.rings(color, [[0, 0.01, 0.01, cz, x], [0.004, boot * width, 0.37, cz, x], [top, boot * width, 0.372, cz, x], [top + 0.003, 0.01, 0.01, cz, x]], 28, 0.1);
  const heel = () => {
    if (!skin) return;
    m.rings(skin, [[0.06, boot * 0.62, 0.15, -0.02, x], [0.2, boot * 0.66, 0.16, -0.02, x], [0.42, boot * 0.6, 0.14, 0, x]], 16);
    m.ball(skin, x, 0.1, -0.06, boot * 0.6, 0.06, 0.13, 0, 12);
  };
  switch (kind) {
    case 'Velvet Slippers':
    case 'Dhaka Slippers': {
      const velvet = kind === 'Velvet Slippers';
      heel();
      sole(velvet ? '#1d1c1f' : '#c99b62', 0.065);
      m.rings(velvet ? '#efe3c6' : '#a8794a', [[0.062, boot * 1.035, 0.373, cz, x], [0.075, boot * 1.035, 0.373, cz, x]], 28);
      m.rings(velvet ? '#a3101c' : '#c99b62', [[0.075, boot * 0.99, 0.355, cz, x], [0.078, 0.01, 0.01, cz, x]], 28);
      // Toe box over the front of the foot.
      m.surface(
        velvet ? '#c2121f' : '#1c1a20',
        m.compact ? 5 : 10,
        (a, j) => {
          const t = j / (m.compact ? 5 : 10);
          const e = cos(t * PI * 0.5),
            h = 0.135 * sin(t * PI * 0.5);
          const front = cos(a) > 0 ? 1 : 0.35;
          const point = 1 + 0.25 * max(0, cos(a)) ** 6;
          return [x + boot * 0.98 * e * sin(a), 0.075 + h, cz + 0.12 + 0.25 * e * point * cos(a) * front];
        },
        m.compact ? 16 : 32,
        velvet ? 0.32 : 0.12,
        velvet ? undefined : (p, a, j) => (hash(floor(a * 40), j * 7) > 0.86 ? rgb(hash(j, a) > 0.5 ? '#e8e2da' : '#c0303a') : rgb('#1c1a20')),
      );
      break;
    }
    case 'Beaded Sandals': {
      heel();
      if (skin) m.ball(skin, x, 0.11, cz + 0.22, boot * 0.8, 0.07, 0.16, 0, 12);
      sole('#191719', 0.06);
      m.rings(gold, [[0.06, boot * 1.035, 0.373, cz, x], [0.075, boot * 1.035, 0.373, cz, x]], 28, 0.6);
      m.rings('#a3101c', [[0.075, boot * 0.99, 0.355, cz, x], [0.079, 0.01, 0.01, cz, x]], 28, 0.2);
      // Wide velvet strap over the instep.
      const span = m.compact ? 4 : 8;
      m.surface('#b8121f', span, (a, j) => {
        const t = a / 2;
        const z = cz + 0.04 + (j / span) * 0.2;
        return [x + boot * 1.02 * cos(t), 0.075 + 0.17 * sin(t), z];
      }, m.compact ? 16 : 28, 0.3);
      const top: Point = [x, 0.25, cz + 0.14];
      m.ball('#f6c84a', top[0], top[1], top[2], 0.04, 0.02, 0.04, 0, 10, 0.8);
      if (!m.compact)
        for (let i = 0; i < 8; i++) {
          const t = (tau * i) / 8;
          m.ball(i % 2 ? pearl : gold, x + 0.075 * cos(t), 0.245 - 0.01 * abs(cos(t)), cz + 0.14 + 0.075 * sin(t), 0.018, 0.012, 0.018, 0, 6, 0.6);
          m.ball('#e0a83a', x + boot * 0.85 * cos(t * 0.5 + 0.2), 0.075 + 0.16 * sin(t * 0.5 + 0.2), cz + 0.06 + (i % 2) * 0.12, 0.016, 0.016, 0.016, 0, 6, 0.6);
        }
      break;
    }
    case 'Soontara Runner':
    case 'Soontara Dhaka': {
      const runner = kind === 'Soontara Runner';
      const upper = runner ? '#1d2a5a' : '#5a1a2a';
      m.rings(upper, [[0.064, boot, 0.35, cz, x], [0.151, boot, 0.355, 0.125, x], [0.211, boot * 0.95, 0.33, 0.108, x], [0.269, boot * 0.79, 0.237, 0.04, x], [0.358, boot * 0.756, 0.178, 0, x], [0.359, 0.005, 0.005, 0, x]], 24, runner ? 0.12 : 0.06);
      const soleColor = runner ? '#f4f2ee' : '#c98a4a';
      m.rings(soleColor, [[0.018, 0.01, 0.01, 0.119, x], [0.026, boot * 1.02, 0.38, 0.119, x], [0.115, boot * 1.05, 0.385, 0.12, x], [0.118, boot * 0.9, 0.35, 0.12, x]], 24, 0.1);
      // Side panel: a grey stripe or a striped handloom inset, on both sides.
      // Width of the upper at height y, so the panel sits on its surface.
      const across = (y: number, z: number) => {
        const w = y < 0.151 ? boot : y < 0.211 ? boot * (1 - 0.05 * (y - 0.151) / 0.06) : boot * (0.95 - 0.16 * (y - 0.211) / 0.058);
        const along = (z - cz) / 0.35;
        return w * Math.sqrt(max(0.05, 1 - along * along)) + 0.008;
      };
      for (const k of [-1, 1]) {
        const path: Point[] = (runner
          ? [[0.12, 0.3], [0.17, 0.18], [0.22, 0.05], [0.25, -0.05]]
          : [[0.13, 0.26], [0.15, 0.12], [0.17, -0.02], [0.18, -0.12]]
        ).map(([y, z]) => [x + k * across(y, z), y, z] as Point);
        ribbon(m, path, runner ? 0.06 : 0.1, runner
          ? '#b8bcc4'
          : (u) => rgb(['#c0262d', '#f2c418', '#1f4a8a', '#f08a24', '#1b6b44'][floor(u * 40) % 5]), 0.004, 0.15);
      }
      // Laces across the instep, and the tongue above them.
      for (let i = 0; i < 4; i++) {
        const z = 0.06 + i * 0.055,
          y = 0.3 - (z - 0.04) * 0.55;
        m.stroke(runner ? '#e9ecf2' : '#d9b07a', [[x - boot * 0.42, y, z, 0.011], [x, y + 0.012, z, 0.012], [x + boot * 0.42, y, z, 0.011]], 5);
      }
      m.ball(upper, x, 0.33, 0.02, boot * 0.42, 0.04, 0.09, 0.5, 10);
      if (runner) m.ball('#f4f2ee', x + side * boot * 0.98, 0.28, -0.12, 0.012, 0.04, 0.04);
      break;
    }
  }
}

/** A displayed pair for the shoe wall. */
export function shoePair(kind: ShoeName, skin = '') {
  const m = new Model();
  for (const s of [-1, 1]) shoe(m, kind, s * 0.17, 0.213, skin, s);
  return m;
}

// ================================================================ Gamepal Clothing
// The Durbar Marg collection is built from recipes: a few shared pieces
// (patterns, skirts, sashes, open-front panels, belts, beads) put together per
// set, after the owner's reference photos.
type Weave = (u: number, v: number) => RGB;
type Trim = string | Weave;
type RecipeName = Extract<(typeof import('../pasal/catalog'))['garments'][number], { store: 'Gamepal' }>['name'];
type Recipe = {
  spec: Spec;
  top?: Paint;
  legs?: Paint;
  cuff?: Trim;
  ankle?: Trim;
  head?: 'band' | 'fur' | 'flower' | 'crown' | 'cap' | 'fox';
  build: (k: Kit) => void;
};

// ---------------- patterns
const plainWeave = (base: string): Paint => {
  const b = rgb(base);
  return (x, y, z) => mix(b, rgb('#ffffff'), 0.045 * hash(floor(y * 50), floor((atan2(x, z) / tau + 0.5) * 70)));
};
const slubWeave = (base: string, light: string, dark: string): Paint => {
  const b = rgb(base), l = rgb(light), d = rgb(dark);
  return (x, y, z) => {
    const n = hash(floor(y * 60), floor((atan2(x, z) / tau + 0.5) * 90));
    return mix(b, n > 0.5 ? l : d, 0.7 * abs(n - 0.5));
  };
};
const brocade = (base: string, bloom: string, thread: string): Paint => {
  const b = rgb(base), f = rgb(bloom), t = rgb(thread);
  return (x, y, z) => {
    const u = (atan2(x, z) / tau + 0.5) * 16, v = y * 5.5;
    const cu = fract(u + 0.5 * (floor(v) % 2)) - 0.5, cv = fract(v) - 0.5;
    const r = hypot(cu, cv * 1.1), petal = 0.27 + 0.09 * cos(6 * atan2(cv, cu));
    if (r < 0.08) return t;
    if (r < petal) return mix(b, f, 0.8);
    if (abs(r - 0.4) < 0.025) return mix(b, t, 0.6);
    return b;
  };
};
const diamonds = (base: string, line: string): Paint => {
  const b = rgb(base), l = rgb(line);
  return (x, y, z) => {
    const u = (atan2(x, z) / tau + 0.5) * 22, v = y * 6;
    const d = abs(fract(u) - 0.5) + abs(fract(v) - 0.5);
    return abs(d - 0.32) < 0.07 || d < 0.07 ? l : b;
  };
};
const stripes = (base: string, colors: string[]): Paint => {
  const b = rgb(base), cs = colors.map(rgb);
  return (x, y, z) => {
    const u = (atan2(x, z) / tau + 0.5) * 30;
    const k = floor(u), f = fract(u);
    if (f > 0.42 && f < 0.58) {
      // A zigzag thread down the middle of each stripe.
      const zig = abs(fract(y * 9 + (k % 2) * 0.5) - 0.5) * 0.24;
      return abs(f - 0.5 - zig + 0.06) < 0.05 ? cs[(k + 1) % cs.length] : cs[k % cs.length];
    }
    return b;
  };
};
const rosePaint = (base: string, red: string, leaf: string, scale = 1): Paint => {
  const b = rgb(base), r0 = rgb(red), l = rgb(leaf);
  return (x, y, z) => {
    const u = (atan2(x, z) / tau + 0.5) * 18 * scale, v = y * 6 * scale;
    const cu = fract(u + 0.5 * (floor(v) % 2)) - 0.5, cv = fract(v) - 0.5;
    const r = hypot(cu, cv), rose = 0.25 + 0.07 * cos(5 * atan2(cv, cu));
    if (r < rose * 0.45) return mix(r0, rgb('#7d1020'), 0.5);
    if (r < rose) return r0;
    if (abs(abs(cu) - 0.36) < 0.06 && abs(cv) < 0.2) return l;
    return b;
  };
};
const tartan = (u: number, v: number): RGB => {
  const a = fract(u * 4), b = fract(v * 4);
  const red = rgb('#b3192b'), dark = rgb('#1c2a3c'), green = rgb('#1f5a3a'), yellow = rgb('#e8c84a');
  if (abs(a - 0.5) < 0.03 || abs(b - 0.5) < 0.03) return yellow;
  if (a < 0.22 && b < 0.22) return dark;
  if (a < 0.22 || b < 0.22) return mix(red, green, 0.55);
  return red;
};

// ---------------- skirt patterns, as (u around, y up)
type Cloth = (u: number, y: number) => RGB;
const check = (base: string, line: string, dot?: string, hem?: Cloth, hemTop = 0.62): Cloth => {
  const b = rgb(base), l = rgb(line), d = dot ? rgb(dot) : undefined;
  return (u, y) => {
    if (hem && y < hemTop) return hem(u, y);
    const cu = fract(u * 20), cy = fract(y * 3.6);
    if (cu < 0.05 || cy < 0.05) return l;
    if (d && abs(fract(u * 160) - 0.5) < 0.2 && abs(fract(y * 28) - 0.5) < 0.2) return d;
    return b;
  };
};
const floralHem = (ground: string, ink: string, accent: string): Cloth => {
  const g = rgb(ground), k = rgb(ink), a = rgb(accent);
  return (u, y) => {
    if (y < 0.36 || (y > 0.57 && y < 0.6)) return k;
    const cu = fract(u * 30) - 0.5, cy = (y - 0.47) * 9;
    const r = hypot(cu, cy), petal = 0.3 + 0.1 * cos(6 * atan2(cy, cu));
    if (r < 0.1) return a;
    if (r < petal) return k;
    return g;
  };
};
const bands = (base: string, rows: [number, number, string][]): Cloth => {
  const b = rgb(base), rs = rows.map(([a, c, col]) => [a, c, rgb(col)] as const);
  return (u, y) => rs.find(([a, c]) => y >= a && y < c)?.[2] ?? b;
};
const handloom = (u: number, y: number): RGB => {
  const k = floor(y * 26);
  const colors = ['#0f5a3e', '#13664a', '#0b4a33', '#7a3a2a', '#13664a', '#e0b64a', '#0f5a3e', '#b3302a'];
  return mix(rgb(colors[k % colors.length]), rgb('#000000'), 0.1 * hash(floor(u * 80), k));
};

// ---------------- the kit
type Kit = {
  m: Model;
  fit: Fit;
  sp: Spec;
  skirt: (cloth: Cloth, overlap?: string, n?: number) => void;
  kachhad: (cloth: Cloth, overlap: string) => void;
  wrap: (trim: Trim, width: number, curve?: 'straight' | 'curved', top?: number, hem?: number) => void;
  hem: (trim: Trim, at?: number, h?: number) => void;
  collar: (trim: Trim) => void;
  patuka: (color: string, edge?: string, low?: number, high?: number, tail?: boolean) => void;
  sash: (color: string, slope: number, centre: number, width: number, tint?: Cloth, out?: number) => void;
  panel: (color: string, a0: number, a1: number, low: number, high: (a: number) => number, out?: number, tint?: Paint) => void;
  fall: (color: string, a0: number, a1: number, top: number, bottom: number, dots?: string) => void;
  beads: (color: string | ((i: number) => string), count: number, drop: number, size: number, top?: number) => void;
  bloom: (y: number, a: number, size: number, petal: string, heart: string, out?: number) => void;
  at: (y: number, a: number, out?: number) => Point;
};

function skirtProfile(fit: Fit, knee = false): Ring[] {
  const { bulk, hip } = fit;
  const w = 0.728 * bulk;
  // Rows in between let the cloth follow the seat when the body is sculpted.
  return dense(
    knee
      ? [
          [0.92, hip + 0.16, 0.47 * bulk],
          [1.4, hip + 0.13, 0.44 * bulk],
          [1.85, hip + 0.1, 0.41 * bulk],
          [2.08, hip + 0.065, 0.38 * bulk],
        ]
      : [
          [0.33, w, 0.55 * bulk],
          [0.61, w * 0.943, 0.512 * bulk],
          [1.2, (w * 0.943 + hip + 0.091) / 2, (0.512 * bulk + 0.4 * bulk) / 2],
          [1.77, hip + 0.091, 0.4 * bulk],
          [2.019, hip + 0.035, 0.37 * bulk],
        ],
    3,
  );
}
/** A point on the outside of a skirt profile at height y. */
function onProfile(rows: Ring[], y: number, a: number, out = 0): Point {
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1][0] < y) i++;
  const lo = rows[i], hi = rows[i + 1];
  const t = max(0, min(1, (y - lo[0]) / (hi[0] - lo[0])));
  const w = lo[1] + (hi[1] - lo[1]) * t + out, d = lo[2] + (hi[2] - lo[2]) * t + out;
  return [w * sin(a), y, d * cos(a)];
}
const trimColor = (trim: Trim, u: number, v: number) => (typeof trim === 'string' ? rgb(trim) : trim(u, v));
function trimRing(m: Model, trim: Trim, [y, w, d, z = 0, x = 0]: Ring, h: number) {
  band(m, [[y - 0.01, w * 1.06, d * 1.06, z, x], [y + h, w * 1.07, d * 1.07, z, x]], (u, v) => trimColor(trim, u * 16, (v - y) / h), 64, 0.2);
}

function cook(m: Model, recipe: Recipe, sp: Spec, fit: Fit, ranges: Ranges) {
  if (recipe.top) {
    repaint(m, ranges.suit, recipe.top);
    for (const r of ranges.sleeves) repaint(m, r, recipe.top);
  }
  if (recipe.legs) for (const r of ranges.legs) repaint(m, r, recipe.legs);
  const at = (y: number, a: number, out = 0) => torso(fit, y, a, out);
  const kit: Kit = {
    m, fit, sp, at,
    skirt(cloth, overlap, n = 160) {
      const rows = skirtProfile(fit);
      m.rings(sp.skirt ?? '#222', [[0.33, 0.001, 0.001], [0.33, rows[0][1] - 0.002, rows[0][2] - 0.002]], 48);
      band(m, rows, cloth, m.compact ? 64 : n, 0.1);
      if (overlap) {
        const edge: Point[] = [];
        for (let i = 0; i <= 10; i++) edge.push(onProfile(rows, 0.34 + i * 0.166, 0.55, 0.006));
        m.stroke(overlap, edge.map(([x, y, z]) => [x, y, z, 0.014]), 6);
      }
    },
    kachhad(cloth, overlap) {
      const rows = skirtProfile(fit, true);
      band(m, rows, cloth, m.compact ? 56 : 128, 0.08);
      m.rings(tone(sp.top, 0.9), [[0.92, rows[0][1] - 0.01, rows[0][2] - 0.01], [0.92, 0.001, 0.001]], 40);
      const edge: Point[] = [];
      for (let i = 0; i <= 8; i++) edge.push(onProfile(rows, 0.93 + i * 0.14, 0.7 - i * 0.03, 0.006));
      m.stroke(overlap, edge.map(([x, y, z]) => [x, y, z, 0.012]), 6);
    },
    wrap(trim, width, curve = 'straight', top = 3.2, hem = sp.hem) {
      ribbon(m, wrapEdge(fit, hem, curve, top), width, typeof trim === 'string' ? trim : (u, side) => trim(u * 22, side > 0 ? 0.3 : 0.7), 0.008, 0.2);
    },
    hem(trim, y = sp.hem, h = 0.09) {
      band(m, [[y - 0.005, fit.hip + 0.06, 0.37 * fit.bulk], [y + h, fit.hip + 0.058, 0.368 * fit.bulk]], (u, v) => trimColor(trim, u * 60, (v - y) / h), 128, 0.2);
    },
    collar(trim) {
      band(m, [[3.13, 0.262, 0.255], [3.3, 0.222, 0.218]], (u, v) => trimColor(trim, u * 24, (v - 3.13) * 6), 96, 0.2);
    },
    patuka(color, edge, low = 1.84, high = 2.16, tail = true) {
      const c = rgb(color), e = edge ? rgb(edge) : c;
      band(m, [[low, fit.hip + 0.12, 0.42 * fit.bulk], [(low + high) / 2, fit.hip + 0.1, 0.41 * fit.bulk], [high, fit.mid + 0.09, fit.depth + 0.08]], (u, y) =>
        y < low + 0.05 ? e : abs(fract(u * 20) - 0.5) < 0.03 ? mix(c, rgb('#000000'), 0.08) : c, 112, 0.1);
      if (tail) {
        const h = fit.hip;
        m.stroke(color, [[h * 0.85, low + 0.12, 0.32, 0.065], [h * 0.95, low - 0.15, 0.33, 0.07], [h * 0.9, low - 0.45, 0.35, 0.05]], 8);
        if (edge) m.stroke(edge, [[h * 0.9, low - 0.43, 0.355, 0.052], [h * 0.88, low - 0.51, 0.36, 0.045]], 6);
      }
    },
    sash(color, slope, centre, width, tint, out = 0.07) {
      const rows = m.compact ? 3 : 8;
      const base = rgb(color);
      m.surface(color, rows, (a, j) => {
        const y = centre + slope * sin(a) + (j / rows - 0.5) * width;
        return torso(fit, min(3.17, max(1.7, y)), a, out + 0.01 * (j % 2));
      }, m.compact ? 48 : 112, 0.12, tint ? (_, a, j) => tint(a / tau, j / rows) : () => base);
    },
    panel(color, a0, a1, low, high, out = 0.05, tint) {
      const rows = m.compact ? 6 : 16;
      const n = m.compact ? 20 : 44;
      m.surface(color, rows, (a, j) => {
        const i = Math.round((a / tau) * n);
        const ang = a0 + ((a1 - a0) * i) / (n - 1);
        const y = low + ((high(ang) - low) * j) / rows;
        return torso(fit, y, ang, out + 0.008 * (1 - j / rows));
      }, n, 0.18, tint ? (p) => tint(p[0], p[1], p[2]) : undefined);
    },
    fall(color, a0, a1, top, bottom, dots) {
      // A shawl falling from the shoulder over the skirt, in front.
      const rows = m.compact ? 8 : 20, n = m.compact ? 10 : 24;
      const profile = skirtProfile(fit);
      const point = (ang: number, y: number, out: number): Point => {
        const t = torso(fit, max(y, 1.75), ang, out);
        const s = onProfile(profile, min(y, 2.0), ang, out + 0.02);
        return y > 2.0 ? t : y < 1.75 ? s : (hypot(t[0], t[2]) > hypot(s[0], s[2]) ? t : s);
      };
      const base = rgb(color);
      m.surface(color, rows, (a, j) => {
        const i = Math.round((a / tau) * n);
        const ang = a0 + ((a1 - a0) * i) / (n - 1);
        const y = bottom + (top - bottom) * (j / rows) + 0.18 * (ang - a0);
        return point(ang, y, 0.085);
      }, n, 0.25, dots ? (p, a, j) => (!m.compact && hash(Math.round((a / tau) * n), j) > 0.86 ? rgb(dots) : base) : undefined);
    },
    beads(color, count, drop, size, top = 3.13) {
      strand(m, fit, color, m.compact ? Math.ceil(count / 2) : count, drop, size, top);
    },
    bloom(y, a, size, petal, heart, out = 0.075) {
      if (!m.compact || size > 0.06) flower(m, fit, y, a, size, petal, heart, out);
    },
  };
  recipe.build(kit);
}

const W = (top: string, skirt: string, sleeve: number, extra: Partial<Spec> = {}): Spec => ({ men: false, top, trim: top, collar: top, sleeve, hem: 1.777, skirt, ...extra });
const M = (top: string, pants: string, hem: number, extra: Partial<Spec> = {}): Spec => ({ men: true, top, trim: top, collar: top, sleeve: 1.77, hem, pants, ...extra });
const goldBeads = (i: number) => (i % 3 === 1 ? gold : '#b3192b');

const recipes: Record<RecipeName, Recipe> = {
  'Red Wrap Lungi Set': {
    spec: W('#a8182c', '#1c1b20', 2.25),
    top: plainWeave('#a8182c'),
    cuff: '#8a1222',
    build: (k) => {
      k.skirt(check('#1c1b20', '#4a4a52', undefined, floralHem('#1c1b20', '#3f7a3a', '#e2c04a')), '#26252b');
      k.wrap('#8a1222', 0.04, 'straight', 3.18, 2.2);
    },
  },
  'Maroon Piped Cholo': {
    spec: W('#6e1424', '#1d1c21', 2.62),
    top: plainWeave('#6e1424'),
    cuff: gold,
    build: (k) => {
      k.skirt(check('#1d1c21', '#3c3a40', '#6f6a5e', floralHem('#242228', '#d8c7a0', '#b08a4a'), 0.6), '#2a282e');
      k.wrap(gold, 0.025, 'straight', 3.2, 2.15);
      k.collar(gold);
      // Tie bow at the side waist.
      const q = k.at(2.15, 1.0, 0.03);
      k.m.ball('#6e1424', q[0], q[1], q[2], 0.05, 0.04, 0.04);
      k.m.stroke('#6e1424', [[q[0], q[1], q[2], 0.02], [q[0] + 0.05, q[1] - 0.3, q[2] + 0.03, 0.015]], 6);
      k.m.stroke('#6e1424', [[q[0], q[1], q[2], 0.02], [q[0] + 0.1, q[1] - 0.22, q[2] - 0.02, 0.015]], 6);
    },
  },
  'Turquoise Brocade Set': {
    spec: W('#1aa5c4', '#2a221e', 2.62),
    top: brocade('#1aa5c4', '#66d2e4', '#d9b35a'),
    cuff: '#d9b35a',
    head: 'band',
    build: (k) => {
      k.skirt(check('#2a221e', '#151110', '#6a5a40'), '#151110');
      k.collar('#1aa5c4');
      k.sash('#b3101e', 0.55, 2.5, 0.42, (u, v) => (!k.m.compact && hash(floor(u * 40), floor(v * 6)) > 0.88 ? rgb(gold) : rgb('#b3101e')));
      k.fall('#b3101e', -0.95, -0.05, 2.75, 0.95, gold);
      k.beads((i) => (i % 2 ? gold : '#b3192b'), 22, 0.62, 0.05, 3.14);
    },
  },
  'Velvet Phul Shawl': {
    spec: W('#5a0f22', '#232027', 1.77),
    top: plainWeave('#5a0f22'),
    cuff: '#d8232f',
    head: 'band',
    build: (k) => {
      k.skirt(check('#232027', '#121014', '#5a5560'), '#121014');
      drape(k.m, k.fit, '#5e1022', (a) => 3.2 - 0.55 * max(0, cos(a)) ** 3, (a) => 1.9 - 0.4 * sin(a + 0.4), 0.06, 0.32);
      const zig: Point[] = [];
      for (let i = 0; i <= 48; i++) {
        const a = -PI + (tau * i) / 48;
        zig.push(k.at(1.93 - 0.4 * sin(a + 0.4) + 0.03 * (i % 2), a, 0.08));
      }
      ribbon(k.m, zig, 0.025, '#d8232f', 0.006, 0.3);
      for (const [y, a] of [[2.6, 0.4], [2.2, -0.3], [2.4, 1.2], [2.0, 0.9], [2.5, PI], [2.3, -1.3]] as const) k.bloom(y, a, 0.07, '#e02a35', '#f2c12e');
      k.beads((i) => (i % 4 === 0 ? gold : '#e9774a'), 26, 0.4, 0.04, 3.14);
      k.beads('#c0242e', 30, 0.55, 0.025, 3.12);
    },
  },
  'Silver Coin Shawl Set': {
    spec: W('#b3202a', '#151418', 1.77, { sleeveColor: '#b3202a' }),
    top: plainWeave('#b3202a'),
    cuff: '#1a1a1e',
    build: (k) => {
      k.skirt(check('#151418', '#2a2830'), '#c0242e');
      drape(k.m, k.fit, '#141317', (a) => 3.2 - 0.5 * max(0, cos(a - 0.3)) ** 3, (a) => 1.6 - 0.45 * sin(a - 0.5), 0.065, 0.2);
      const edge: Point[] = [];
      for (let i = 0; i <= 40; i++) {
        const a = -PI + (tau * i) / 40;
        edge.push(k.at(1.63 - 0.45 * sin(a - 0.5), a, 0.085));
      }
      ribbon(k.m, edge, 0.05, '#c0242e', 0.006, 0.25);
      for (const [y, a] of [[2.6, 0.6], [2.2, 0.1], [2.45, -0.6], [1.95, 0.5], [2.5, PI - 0.4], [2.1, -1.2], [2.7, 1.4]] as const) k.bloom(y, a, 0.05, '#d8232f', '#e2a43a');
      k.beads((i) => (i % 2 ? '#dcdcdc' : '#c0c0c4'), 22, 0.5, 0.05, 3.12);
      k.beads((i) => (i % 5 ? '#d8452f' : '#2a2a2a'), 34, 0.38, 0.022, 3.14);
    },
  },
  'White Print Fariya': {
    spec: W('#f1ece9', '#f1ece9', 1.77),
    top: rosePaint('#f1ece9', '#c8283d', '#6b8a6e', 1.3),
    cuff: '#c8283d',
    head: 'band',
    build: (k) => {
      const rose = rosePaint('#f1ece9', '#c8283d', '#6b8a6e', 1.3);
      k.skirt((u, y) => (y < 0.45 ? rgb('#c8283d') : rose(sin(u * tau), y, cos(u * tau))), '#c8283d');
      k.wrap('#c8283d', 0.06, 'straight', 3.18, 2.2);
      k.patuka('#f6f3ee', undefined, 1.86, 2.12, false);
      k.sash('#f8f6f2', 0.6, 2.45, 0.34);
      k.beads('#1f8a43', 60, 0.62, 0.02, 3.13);
      k.beads((i) => (i % 3 ? '#e9774a' : gold), 26, 0.36, 0.035, 3.15);
      k.beads('#f2c21c', 50, 0.3, 0.018, 3.15);
    },
  },
  'Brocade Apron Dress': {
    spec: W('#1f9ec0', '#1f9ec0', 1.77, { sleeveColor: '#17161a' }),
    top: brocade('#1f9ec0', '#e0c25a', '#f2d98a'),
    cuff: '#17161a',
    head: 'fur',
    build: (k) => {
      const b = brocade('#1f9ec0', '#e0c25a', '#f2d98a');
      k.skirt((u, y) => b(sin(u * tau), y, cos(u * tau)));
      // Striped apron over the front of the skirt.
      const stripe = ['#c0262d', '#f4efe6', '#2c5aa8', '#e8b84a', '#7a3a2a', '#f4efe6', '#1f7a4a', '#c0262d'];
      const rows = skirtProfile(k.fit);
      const n = k.m.compact ? 14 : 30, r = k.m.compact ? 8 : 26;
      k.m.surface('#ffffff', r, (a, j) => {
        const ang = -0.75 + (1.5 * Math.round((a / tau) * n)) / (n - 1);
        return onProfile(rows, 0.55 + (1.45 * j) / r, ang, 0.02);
      }, n, 0.1, (p) => rgb(stripe[floor(p[1] * 14) % stripe.length]));
      // Open black cardigan to the hip, with a red collar showing.
      k.panel('#17161a', 0.42, PI, 1.62, () => 3.17, 0.06);
      k.panel('#17161a', -PI, -0.42, 1.62, () => 3.17, 0.06);
      k.collar('#c0262d');
      k.beads((i) => (i % 3 === 0 ? '#2aa0b8' : '#d8452f'), 26, 0.56, 0.045, 3.13);
      k.beads((i) => (i % 4 === 0 ? gold : '#d8452f'), 34, 0.4, 0.03, 3.15);
    },
  },
  'Green Handloom Set': {
    spec: W('#14583a', '#0f5a3e', 1.77),
    top: plainWeave('#14583a'),
    cuff: '#0f4a30',
    build: (k) => {
      k.skirt(handloom, '#0b4a33');
      k.patuka('#f2c418', undefined, 1.86, 2.1, false);
      k.sash('#f4f1ea', 0.62, 2.45, 0.3, (u, v) => (v > 0.8 ? rgb('#c0262d') : rgb('#f4f1ea')));
      k.beads((i) => (i % 5 === 0 ? '#e9774a' : '#2aa055'), 56, 0.5, 0.022, 3.14);
      k.beads((i) => (i % 2 ? '#e9774a' : '#f4f1ea'), 24, 0.3, 0.03, 3.16);
    },
  },
  'Red Border Patasi': {
    spec: W('#171619', '#171619', 1.9),
    top: (x, y) => (y > 2.4 && hash(floor(y * 40), floor(x * 60)) > 0.6 ? rgb('#e8e2da') : rgb('#1c1b1f')),
    cuff: '#c0262d',
    build: (k) => {
      k.skirt((u, y) => (y < 0.48 ? (y < 0.44 ? rgb('#c0262d') : rgb('#171619')) : rgb('#171619')), '#c0262d');
      // The patasi wraps over the blouse to the chest, its red edge rising across the front.
      drape(k.m, k.fit, '#171619', (a) => 2.75 - 0.25 * sin(a), () => 1.85, 0.035, 0.14);
      const edge: Point[] = [];
      for (let i = 0; i <= 10; i++) edge.push(k.at(2.72 - i * 0.09, 0.4 + i * 0.03, 0.06));
      ribbon(k.m, edge, 0.07, '#c0262d', 0.006, 0.2);
      k.sash('#f6f3ee', 0.6, 2.5, 0.32, (u, v) => (v < 0.2 ? rgb('#c0262d') : rgb('#f6f3ee')), 0.09);
      k.beads('#b3192b', 40, 0.4, 0.024, 3.14);
    },
  },
  'Diamond Blouse Set': {
    spec: W('#c42a36', '#141317', 1.77),
    top: diamonds('#f3ece4', '#c42a36'),
    cuff: '#c42a36',
    head: 'flower',
    build: (k) => {
      k.skirt(bands('#141317', [[0.33, 0.42, '#c0262d'], [0.42, 0.44, gold], [0.78, 0.86, '#c0262d'], [0.86, 0.875, gold]]), '#c0262d');
      k.sash('#f8f6f2', 0.5, 2.4, 0.5, (u, v) => (v < 0.2 ? diamonds('#f8f6f2', '#c42a36')(sin(u * tau), 2 + v, cos(u * tau)) : rgb('#f8f6f2')), 0.08);
      k.beads((i) => (i % 2 ? '#d9d9dc' : '#b8b8bc'), 30, 0.5, 0.03, 3.13);
      k.beads('#b3192b', 40, 0.58, 0.02, 3.12);
    },
  },
  'Striped Daura Suruwal': {
    spec: M('#2a1a20', '#2a1a20', 1.15),
    top: stripes('#2a1a20', ['#1f5a3a', '#d9a84a', '#ece6dc', '#7a1a2a']),
    legs: stripes('#2a1a20', ['#1f5a3a', '#d9a84a', '#ece6dc', '#7a1a2a']),
    cuff: '#7a1a2a',
    ankle: '#7a1a2a',
    build: (k) => {
      k.wrap('#7a1a2a', 0.025);
      k.hem('#7a1a2a', 1.15, 0.03);
      k.collar('#2a1a20');
      k.patuka('#f6f3ee', '#e6e1d8');
    },
  },
  'Embroidered Black Shirt': {
    spec: M('#18171b', '#b9a47e', 1.62, { sleeve: 2.62 }),
    top: plainWeave('#18171b'),
    legs: plainWeave('#b9a47e'),
    cuff: dhaka('#2a1a20', ['#c0262d', '#1f6b3a', '#e88a2a', '#f2e6d6']),
    build: (k) => {
      const weave = dhaka('#2a1a20', ['#c0262d', '#1f6b3a', '#e88a2a', '#f2e6d6']);
      k.collar(weave);
      k.hem('#18171b', 1.62, 0.02);
      // Two embroidered bands down one side of the chest.
      for (const a of [-0.42, -0.6]) {
        const path: Point[] = [];
        for (let y = 3.12; y > 1.68; y -= 0.06) path.push(k.at(y, a, 0.006));
        ribbon(k.m, path, 0.06, (u) => weave(u * 14, 0.5), 0.006, 0.2);
      }
      const placket: Point[] = [];
      for (let y = 3.15; y > 2.55; y -= 0.05) placket.push(k.at(y, 0, 0.006));
      ribbon(k.m, placket, 0.07, (u) => weave(u * 14, 0.5), 0.006, 0.2);
      for (let i = 0; i < 3; i++) {
        const q = k.at(3.0 - i * 0.16, 0, 0.03);
        k.m.ball('#a87a4a', q[0], q[1], q[2], 0.028, 0.028, 0.014, 0, 10, 0.4);
      }
      const pocket: Point[] = [k.at(2.72, 0.42, 0.008), k.at(2.72, 0.66, 0.008)];
      ribbon(k.m, pocket, 0.06, (u) => weave(u * 14, 0.5), 0.006, 0.2);
    },
  },
  'White Dhaka Daura': {
    spec: M('#eeece6', '#ebe9e2', 1.2),
    top: slubWeave('#eeece6', '#fbfaf6', '#dcd9d0'),
    legs: slubWeave('#ebe9e2', '#f8f7f2', '#d8d5cc'),
    cuff: dhaka('#2c4a8a', ['#c0262d', '#1f6b3a', '#e8b84a', '#7a2a5a']),
    ankle: dhaka('#2c4a8a', ['#c0262d', '#1f6b3a', '#e8b84a', '#7a2a5a']),
    build: (k) => {
      const weave = dhaka('#2c4a8a', ['#c0262d', '#1f6b3a', '#e8b84a', '#7a2a5a']);
      k.wrap(weave, 0.085);
      k.hem(weave, 1.2);
      k.collar(weave);
    },
  },
  'Daura with Blazer': {
    spec: M('#ece2cf', '#e8dec9', 0.98, { sleeveColor: '#141418' }),
    top: slubWeave('#ece2cf', '#f6eedf', '#ddd1ba'),
    legs: slubWeave('#e8dec9', '#f4ecdc', '#d8ccb4'),
    cuff: '#141418',
    build: (k) => {
      k.wrap('#ddd1ba', 0.014);
      k.collar('#ece2cf');
      // Open black blazer with satin lapels and a pocket square.
      const neck = (a: number) => 3.17 - 0.75 * max(0, cos(a)) ** 6;
      k.panel('#141418', 0.3, PI, 1.62, neck, 0.06);
      k.panel('#141418', -PI, -0.3, 1.62, neck, 0.06);
      for (const s of [-1, 1]) {
        const lapel: Point[] = [];
        for (let i = 0; i <= 8; i++) lapel.push(k.at(3.12 - i * 0.11, s * (0.36 + 0.02 * i), 0.075));
        ribbon(k.m, lapel, 0.09, '#24242a', 0.006, 0.5);
      }
      for (let i = 0; i < 2; i++) {
        const q = k.at(2.1 - i * 0.18, -0.34, 0.08);
        k.m.ball('#2a2a30', q[0], q[1], q[2], 0.025, 0.025, 0.012, 0, 8, 0.5);
      }
      const ps = k.at(2.7, 0.55, 0.09);
      k.m.ball('#e8a8b8', ps[0], ps[1], ps[2], 0.05, 0.04, 0.02, 0.3, 8, 0.2);
    },
  },
  'Pink Linen Daura': {
    spec: M('#e7a7bb', '#e3a2b6', 1.0),
    top: slubWeave('#e7a7bb', '#f2c4d2', '#d48ea4'),
    legs: slubWeave('#e3a2b6', '#efc0ce', '#d08aa0'),
    build: (k) => {
      k.wrap('#d48ea4', 0.014, 'curved');
      k.collar('#e7a7bb');
      const q = k.at(2.85, 0.3, 0.03);
      k.m.ball('#d48ea4', q[0], q[1], q[2], 0.025, 0.025, 0.025);
    },
  },
  'Red Daura Waistcoat': {
    spec: M('#cc2a30', '#c4272d', 1.02),
    top: plainWeave('#cc2a30'),
    legs: plainWeave('#c4272d'),
    build: (k) => {
      const weave = dhaka('#a33a3a', ['#e8d9b8', '#2f6a5a', '#e8a84a', '#7a2a2a']);
      k.hem(weave, 1.02, 0.08);
      // Dhaka waistcoat, open at a V-neck, with buttons.
      const grid: Paint = (x, y, z) => weave((atan2(x, z) / tau + 0.5) * 30, y * 8);
      const vneck = (a: number) => 3.08 - 0.5 * max(0, cos(a)) ** 2;
      k.panel('#a33a3a', 0.04, PI, 1.82, vneck, 0.06, grid);
      k.panel('#a33a3a', -PI, -0.04, 1.82, vneck, 0.06, grid);
      for (let i = 0; i < 4; i++) {
        const q = k.at(2.5 - i * 0.16, -0.05, 0.085);
        k.m.ball('#1a1a1e', q[0], q[1], q[2], 0.024, 0.024, 0.012, 0, 8, 0.5);
      }
      k.collar(weave);
    },
  },
  'Kachhad Tartan Set': {
    spec: M('#f2efe8', 'skin', 2.05, { sleeve: 2.62 }),
    top: slubWeave('#f2efe8', '#fbfaf6', '#e2ded4'),
    build: (k) => {
      const linen = slubWeave('#f2efe8', '#fbfaf6', '#e2ded4');
      k.kachhad((u, y) => linen(sin(u * tau), y, cos(u * tau)), '#dcd8ce');
      // Crossed white sashes over the shirt.
      k.sash('#f6f3ec', 0.62, 2.5, 0.2, undefined, 0.06);
      k.sash('#f6f3ec', -0.62, 2.5, 0.2, undefined, 0.075);
      // Leather belt with a brass buckle and a sheathed khukuri.
      band(k.m, [[1.98, k.fit.hip + 0.13, 0.44 * k.fit.bulk], [2.1, k.fit.hip + 0.12, 0.43 * k.fit.bulk]], () => rgb('#6b3a20'), 64, 0.25);
      const b = k.at(2.04, 0, 0.17);
      k.m.ball('#d9a84a', b[0], b[1], b[2], 0.09, 0.07, 0.025, 0, 10, 0.7);
      const s = k.at(2.0, -0.35, 0.17);
      k.m.stroke('#3a2416', [[s[0] - 0.05, s[1] + 0.14, s[2], 0.04], [s[0] + 0.12, s[1] - 0.02, s[2] + 0.03, 0.05], [s[0] + 0.34, s[1] - 0.05, s[2] + 0.04, 0.045], [s[0] + 0.48, s[1] + 0.04, s[2] + 0.02, 0.02]], 8, 0.3);
      k.m.stroke('#8a5a32', [[s[0] - 0.05, s[1] + 0.14, s[2], 0.035], [s[0] - 0.14, s[1] + 0.26, s[2] - 0.01, 0.03]], 6, 0.3);
      k.m.ball('#d9a84a', s[0] + 0.48, s[1] + 0.04, s[2] + 0.02, 0.03, 0.03, 0.03, 0, 8, 0.7);
      // Red tartan scarf around the neck, ends hanging in front.
      band(k.m, [[3.08, 0.3, 0.3], [3.2, 0.27, 0.27]], (u, v) => tartan(u * 6, v * 4), 64, 0.1);
      for (const a of [-0.32, 0.32]) {
        const end: Point[] = [];
        for (let y = 3.1; y > 2.0; y -= 0.1) end.push(k.at(y, a, 0.1));
        ribbon(k.m, end, 0.14, (u, side) => tartan(u * 2, side > 0 ? 0.3 : 0.7), 0.01, 0.1);
      }
    },
  },
  'Kachhad Waistcoat Set': {
    spec: M('#f2efe8', 'skin', 2.05),
    top: slubWeave('#f4f2ec', '#fbfaf6', '#e2ded4'),
    cuff: '#e2ded4',
    build: (k) => {
      const linen = slubWeave('#f2efe8', '#fbfaf6', '#e2ded4');
      k.kachhad((u, y) => linen(sin(u * tau), y, cos(u * tau)), '#dcd8ce');
      const vneck = (a: number) => 3.1 - 0.55 * max(0, cos(a)) ** 2;
      k.panel('#141418', 0.05, PI, 1.92, vneck, 0.05);
      k.panel('#141418', -PI, -0.05, 1.92, vneck, 0.05);
      for (let i = 0; i < 4; i++) {
        const q = k.at(2.48 - i * 0.15, -0.06, 0.08);
        k.m.ball('#2a2a30', q[0], q[1], q[2], 0.024, 0.024, 0.012, 0, 8, 0.5);
      }
      // Embroidered white scarf crossed over the chest, with fringed ends.
      k.sash('#f6f3ec', 0.5, 2.45, 0.24, undefined, 0.09);
      k.sash('#f6f3ec', -0.5, 2.45, 0.24, undefined, 0.1);
      for (const [y, a] of [[2.65, 0.6], [2.25, -0.25], [2.55, -0.75], [2.15, 0.35]] as const) k.bloom(y, a, 0.04, '#d8323f', '#6a7a6a', 0.11);
      for (const s of [-1, 1]) {
        const top = k.at(2.0, s * 0.55, 0.1);
        for (let i = 0; i < 6; i++) k.m.stroke('#f6f3ec', [[top[0] + s * i * 0.02, top[1], top[2], 0.008], [top[0] + s * i * 0.02, top[1] - 0.16, top[2] + 0.01, 0.006]], 4);
      }
    },
  },
  // ---------------- the glass-case collection, sold for cash
  'Cream Shawl Daura': {
    spec: M('#efe6d2', '#ece2cc', 1.2),
    top: diamonds('#efe6d2', '#e2d4b2'),
    legs: diamonds('#ece2cc', '#ddd0b0'),
    cuff: '#9e1424',
    ankle: '#9e1424',
    build: (k) => {
      const gild = goldRun('#9e1424');
      k.collar(gild);
      k.hem(gild, k.sp.hem, 0.08);
      k.patuka('#a01628', gold, 1.95, 2.12, false);
      // A red velvet shawl over the left shoulder, across the chest and down the back, edged in gold.
      stole(k.m, k.fit, { side: 1, front: 1.2, back: 1.35, color: '#a3162a', trim: gild, cross: 0.85, backCross: 0.6, width: 0.3 });
      stole(k.m, k.fit, { side: 1, front: 1.25, back: 1.5, color: '#a3162a', trim: gild, width: 0.24, out: 0.1 });
    },
  },
  'Black Cape Daura': {
    spec: M('#17161b', '#17161b', 1.18),
    top: dots('#17161b', '#e8e4dc'),
    legs: dots('#17161b', '#e8e4dc'),
    cuff: goldRun('#b3192b'),
    build: (k) => {
      const red = goldRun('#b3192b');
      cape(k.m, k.fit, { color: '#f2f0ea', lining: '#e2ded6', trim: '#f8f6f0', bottom: 0.14 });
      k.wrap(red, 0.07, 'curved', 3.18, k.sp.hem);
      k.hem(red, k.sp.hem, 0.1);
      k.collar(red);
      // Beaded blue epaulettes.
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) {
          const q = k.at(3.1, s * (0.9 + i * 0.07), 0.04);
          k.m.ball(i % 2 ? '#2c5fd0' : '#f2f0ea', q[0], q[1] + 0.02, q[2], 0.022, 0.022, 0.022, 0, 6, 0.4);
        }
      k.patuka('#f4f2ee', '#b3192b', 1.98, 2.2, false);
      for (const y of [2.04, 2.14]) band(k.m, [[y, k.fit.hip + 0.135, 0.44 * k.fit.bulk], [y + 0.02, k.fit.hip + 0.134, 0.44 * k.fit.bulk]], () => rgb('#b3192b'), 64, 0.2);
      k.beads((i) => (i % 2 ? gold : '#c9952f'), 30, 0.7, 0.03, 3.14);
      k.beads('#b3192b', 34, 0.32, 0.018, 3.16);
      khukuri(k, 2.08, -0.9);
    },
  },
  'Ivory Sherwani Set': {
    spec: M('#f1e8d6', '#efe6d4', 1.02),
    top: scroll('#f1e8d6', '#d8b874'),
    legs: plainWeave('#efe6d4'),
    cuff: goldRun('#f1e8d6'),
    build: (k) => {
      const gild = goldRun('#f1e8d6');
      k.collar(gild);
      k.hem(gild, k.sp.hem, 0.08);
      // A centre placket of gold embroidery and buttons.
      const placket: Point[] = [];
      for (let y = 3.1; y >= 1.05; y -= 0.08) placket.push(k.at(y, 0, 0.012));
      ribbon(k.m, placket, 0.08, (u, side) => (fract(u * 14) < 0.5 ? rgb(gold) : rgb('#c89a48')), 0.008, 0.3);
      k.patuka('#efe4cc', '#e6d2a6', 1.92, 2.14, true);
      k.beads(pearl, 40, 0.42, 0.022, 3.16);
      k.beads(pearl, 44, 0.6, 0.022, 3.15);
      k.beads(pearl, 48, 0.78, 0.022, 3.14);
      const brooch = k.at(2.78, -0.55, 0.06);
      k.m.ball(gold, brooch[0], brooch[1], brooch[2], 0.06, 0.06, 0.02, 0, 12, 0.7);
      // A maroon velvet shawl over the left shoulder, front end to the knee, embroidered in gold.
      stole(k.m, k.fit, { side: 1, front: 1.12, back: 1.2, color: '#5a0f1c', trim: goldRun('#5a0f1c'), width: 0.34, field: sprigs('#5a0f1c', gold, 0.9) });
      khukuri(k, 2.02, 0.5);
    },
  },
  'Sherpa Chuba Set': {
    spec: M('#2c241f', '#232023', 1.05, { sleeveColor: '#c3202c' }),
    top: slubWeave('#2c241f', '#3a302a', '#221c18'),
    legs: plainWeave('#232023'),
    cuff: '#d9a84a',
    head: 'fox',
    build: (k) => {
      // A red shirt shows at the right chest, under the dark chuba.
      k.panel('#c3202c', 0.25, 1.4, 2.4, () => 3.1, 0.02);
      k.hem((u, v) => (v < 0.4 ? rgb('#d9a84a') : rgb('#7a5a3a')), k.sp.hem, 0.1);
      // A fur collar falling over the left shoulder.
      stole(k.m, k.fit, { side: -1, front: 2.1, back: 2.5, color: '#efe4d0', field: fur('#efe4d0'), width: 0.32, out: 0.1 });
      // Red and yellow sashes across the chest and a white khata round the neck.
      k.sash('#c3202c', 0.55, 2.55, 0.16, undefined, 0.09);
      k.sash('#e9bf2e', 0.4, 2.2, 0.12, undefined, 0.1);
      for (const s of [-1, 1]) stole(k.m, k.fit, { side: s, front: 2.3, back: 2.9, color: '#f6f4ee', width: 0.16, out: 0.13, trim: '#f6f4ee' });
      apron(k.m, k.fit, 2.0, 1.12);
    },
  },
  'Royal Velvet Cape Set': {
    spec: M('#a3142a', '#a3142a', 1.15),
    top: sprigs('#a3142a', '#eef0f6', 1.4),
    legs: plainWeave('#a3142a'),
    cuff: blueSilver,
    head: 'cap',
    build: (k) => {
      cape(k.m, k.fit, { color: '#1c2f6e', lining: '#16244f', trim: blueSilver, beads: '#f4f6fa', bottom: 0.2, side: 1 });
      k.collar(blueSilver);
      k.wrap(blueSilver, 0.08, 'curved', 3.18, k.sp.hem);
      k.hem(blueSilver, k.sp.hem, 0.1);
      k.patuka('#a3142a', '#c9d2ea', 1.98, 2.14, false);
      band(k.m, [[2.0, k.fit.hip + 0.135, 0.44 * k.fit.bulk], [2.12, k.fit.hip + 0.134, 0.44 * k.fit.bulk]], (u, v) => blueSilver(u * 30, (v - 2) * 8), 96, 0.3);
      // Silver crescent and starburst embroidered on the chest, pearl strands and an armband.
      const arc: Point[] = [];
      for (let i = 0; i <= 12; i++) arc.push(k.at(2.72 - 0.08 * sin((i / 12) * PI), -0.2 - (i / 12) * 0.7, 0.03));
      ribbon(k.m, arc, 0.05, '#eef0f6', 0.008, 0.5);
      const star = k.at(1.65, -0.05, 0.03);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau;
        k.m.stroke('#eef0f6', [at4(star, 0.012), [star[0] + 0.12 * cos(a), star[1] + 0.12 * sin(a), star[2] + 0.01, 0.004]], 4, 0.5);
      }
      for (const [count, drop] of [[36, 0.35], [40, 0.5], [44, 0.66], [48, 0.82]] as const) k.beads(pearl, count, drop, 0.02, 3.15);
    },
  },
  'Tiered Black Gown': {
    spec: W('#17161b', '#141317', 2.62),
    top: dots('#17161b', '#d8d4cc', 1.6),
    cuff: '#c41e2e',
    build: (k) => {
      tiers(k.m, k.fit, '#131216', '#c41e2e');
      k.wrap((u, v) => (v < 0.34 ? rgb('#c41e2e') : v < 0.67 ? rgb('#a9a7a6') : rgb(gold)), 0.06, 'curved', 3.2, 2.0);
      k.patuka('#f1c52e', '#f1c52e', 1.8, 1.98, false);
    },
  },
  'Pink Floral Cholo Set': {
    spec: W('#ec9fb0', '#d97a8a', 2.62),
    top: rosePaint('#ec9fb0', '#c94a68', '#7e9a7a', 1.3),
    cuff: goldRun('#ec9fb0'),
    build: (k) => {
      k.skirt((u, y) => (abs(fract(u) - 0.5) < 0.09 ? weaveRedWhite(u * 40, y * 10) : mix(rgb('#d97a8a'), rgb('#c46676'), 0.3 * hash(floor(u * 90), floor(y * 40)))), '#b8566a');
      k.wrap(goldRun('#ec9fb0'), 0.07, 'curved', 3.2, 2.05);
      k.hem(goldRun('#ec9fb0'), 1.84, 0.08);
      for (const [count, drop] of [[34, 0.3], [38, 0.42], [42, 0.54], [46, 0.66]] as const) k.beads(pearl, count, drop, 0.018, 3.15);
      k.beads((i) => (i % 2 ? gold : '#f0c860'), 26, 0.36, 0.03, 3.16);
      // A white floral shawl over both shoulders.
      for (const s of [-1, 1]) stole(k.m, k.fit, { side: s, front: 1.2, back: 1.5, color: '#f6f2f0', field: rosePaint2('#f6f2f0', '#e7a0ae'), width: 0.28, out: 0.1, trim: '#f6f2f0' });
    },
  },
  'Maroon Wrap Tunic': {
    spec: W('#5c0d1d', '#1b2232', 2.62),
    top: sprigs('#5c0d1d', gold, 0.8),
    cuff: goldRun('#5c0d1d'),
    build: (k) => {
      k.skirt((u, y) => mix(rgb('#1b2232'), rgb('#2a3448'), 0.4 * (abs(fract(u * 20) - 0.5) < 0.04 || abs(fract(y * 4) - 0.5) < 0.03 ? 1 : 0)), '#151b28');
      tunic(k.m, k.fit, '#5c0d1d', sprigs('#5c0d1d', gold, 0.8), goldRun('#5c0d1d'), 1.2);
      k.wrap(goldRun('#5c0d1d'), 0.08, 'curved', 3.22, 1.25);
      k.collar(goldRun('#5c0d1d'));
    },
  },
  'Silver Scallop Shawl Set': {
    spec: W('#6a0c1c', '#151418', 2.25),
    top: sprigs('#6a0c1c', '#eceff4', 0.7),
    cuff: silverScallop('#6a0c1c'),
    build: (k) => {
      k.skirt(peacockCheck, '#0f0e12');
      k.collar(silverScallop('#6a0c1c'));
      // The velvet shawl: over the left shoulder, a long front fall and a scalloped silver edge.
      stole(k.m, k.fit, { side: 1, front: 1.0, back: 1.4, color: '#6e0d1e', trim: silverScallop('#6e0d1e'), cross: 0.55, width: 0.4, field: sprigs('#6e0d1e', '#eceff4', 0.6), scallop: '#eceff4' });
      k.beads((i) => ['#d8462c', '#e0582f', '#c63a26', '#1a8a5a'][i % 4], 22, 0.5, 0.042, 3.14);
      k.beads((i) => (i % 2 ? gold : '#e9c45a'), 28, 0.62, 0.034, 3.12);
      k.beads('#1a8a5a', 30, 0.36, 0.018, 3.16);
    },
  },
  'Red Velvet Crown Set': {
    spec: W('#9a1022', '#8a1424', 1.77),
    top: sprigs('#9a1022', gold, 1.1),
    cuff: goldRun('#9a1022'),
    head: 'crown',
    build: (k) => {
      k.skirt(bands('#8a1424', Array.from({ length: 14 }, (_, i) => [0.4 + i * 0.1, 0.44 + i * 0.1, i % 3 === 0 ? '#e05a2a' : i % 3 === 1 ? '#5a0e1a' : '#c8283a'] as [number, number, string])), '#6a0f1c');
      k.collar(goldRun('#9a1022'));
      k.wrap(goldRun('#9a1022'), 0.07, 'curved', 3.2, 2.0);
      band(k.m, [[1.82, k.fit.hip + 0.13, 0.44 * k.fit.bulk], [1.96, k.fit.hip + 0.12, 0.43 * k.fit.bulk]], (u, v) => (fract(u * 40) < 0.5 ? rgb(gold) : rgb('#b8892e')), 96, 0.5);
      // A red velvet shawl over the left shoulder with a deep gold border, falling over the skirt.
      stole(k.m, k.fit, { side: 1, front: 0.9, back: 1.2, color: '#a01226', trim: goldRun('#a01226'), cross: 0.5, width: 0.42, field: sprigs('#a01226', gold, 1) });
      k.beads((i) => (i % 2 ? gold : '#e9c45a'), 30, 0.62, 0.04, 3.13);
      k.beads('#1f8a4a', 40, 0.5, 0.02, 3.15);
      k.beads(gold, 26, 0.3, 0.028, 3.16);
    },
  },
};

// ---------------- pieces for the glass-case collection
function blueSilver(u: number, v: number): RGB {
  const k = fract(u);
  if (v < 0.18 || v > 0.82) return rgb('#e6eaf4');
  return abs(k - 0.5) < 0.18 ? rgb('#f4f6fa') : abs(k - 0.5) < 0.3 ? rgb('#3a5ccc') : rgb('#24388a');
}
/** A gold embroidered border with a coloured inner line, as on most of these sets. */
function goldRun(ground: string): Weave {
  const g = rgb(ground);
  return (u, v) => {
    if (v < 0.14 || v > 0.86) return rgb('#c99a45');
    const motif = hypot(fract(u) - 0.5, (v - 0.5) * 1.4);
    return motif < 0.22 ? rgb(gold) : motif < 0.3 ? rgb('#f3d78a') : mix(g, rgb('#2a0a0a'), 0.15);
  };
}
function silverScallop(ground: string): Weave {
  const g = rgb(ground);
  return (u, v) => {
    const arch = 0.35 + 0.3 * abs(sin(u * PI));
    if (v > arch) return g;
    return fract(u * 2) < 0.18 ? g : rgb('#eceff4');
  };
}
function dots(base: string, dot: string, size = 1): Paint {
  const b = rgb(base), d = rgb(dot);
  return (x, y, z) => {
    const u = (atan2(x, z) / tau + 0.5) * 60 * size, v = y * 22 * size;
    return hypot(fract(u + 0.5 * (floor(v) % 2)) - 0.5, fract(v) - 0.5) < 0.13 ? d : b;
  };
}
function sprigs(base: string, thread: string, density = 1): Paint {
  const b = rgb(base), t = rgb(thread);
  return (x, y, z) => {
    const u = (atan2(x, z) / tau + 0.5) * 16 * density, v = y * 5 * density;
    const cu = fract(u + 0.5 * (floor(v) % 2)) - 0.5, cv = fract(v) - 0.5;
    const r = hypot(cu, cv), petal = 0.14 + 0.06 * cos(5 * atan2(cv, cu));
    if (r < 0.05) return t;
    if (r < petal) return mix(b, t, 0.75);
    return mix(b, rgb('#ffffff'), 0.05 * hash(floor(u * 6), floor(v * 6)));
  };
}
function scroll(base: string, thread: string): Paint {
  const b = rgb(base), t = rgb(thread);
  return (x, y, z) => {
    const u = (atan2(x, z) / tau + 0.5) * 28, v = y * 9;
    const d = abs(fract(u) - 0.5) + abs(fract(v) - 0.5);
    if (abs(d - 0.35) < 0.035) return t;
    if (d < 0.08) return mix(b, t, 0.7);
    return b;
  };
}
function fur(base: string): (u: number, t: number) => RGB {
  const b = rgb(base);
  return (u, t) => mix(b, rgb('#b9a68a'), 0.45 * hash(floor(u * 30), floor(t * 60)));
}
function rosePaint2(base: string, rose: string): (u: number, t: number) => RGB {
  const b = rgb(base), r = rgb(rose);
  return (u, t) => {
    const cu = fract(u * 3) - 0.5, cv = fract(t * 14) - 0.5;
    return hypot(cu, cv) < 0.22 + 0.06 * cos(5 * atan2(cv, cu)) ? r : b;
  };
}
const weaveRedWhite = (u: number, v: number): RGB => {
  const d = abs(fract(u) - 0.5) + abs(fract(v) - 0.5);
  return d < 0.25 ? rgb('#c3202c') : abs(d - 0.42) < 0.06 ? rgb('#c3202c') : rgb('#f4f0ec');
};
const peacockCheck: Cloth = (u, y) => {
  if (y < 0.6) {
    const cu = fract(u * 26) - 0.5, cv = (y - 0.38) * 5;
    if (y < 0.36 || (y > 0.56 && y < 0.6)) return rgb('#d2a24a');
    return hypot(cu * 1.4, cv) < 0.3 && cv > -0.4 ? rgb('#d2a24a') : rgb('#121116');
  }
  const cu = fract(u * 12), cy = fract(y * 2.4);
  if (cu < 0.06 || cy < 0.06) return rgb('#101014');
  return abs(fract(u * 120) - 0.5) < 0.22 && abs(fract(y * 26) - 0.5) < 0.22 ? rgb('#b8893c') : rgb('#1a181c');
};

type StoleOptions = {
  /** 1 hangs over the left shoulder, -1 the right. */
  side: number;
  /** Height the front end falls to, and the back end. */
  front: number;
  back: number;
  color: string;
  field?: Paint | ((u: number, t: number) => RGB);
  trim?: Trim;
  /** 0 hangs straight; 1 crosses the chest to the opposite hip. */
  cross?: number;
  backCross?: number;
  width?: number;
  out?: number;
  scallop?: string;
};
/**
 * A whole shawl in one piece: the front end, over the shoulder and down the back,
 * two layers thick with closed edges, so it never stops short or shows a gap.
 */
function stole(m: Model, fit: Fit, o: StoleOptions) {
  const s = o.side,
    da = (o.width ?? 0.28) / 1.1,
    front = 0.6,
    rear = PI - 0.55,
    yS = 3.05,
    out = o.out ?? 0.075;
  const skirt = skirtProfile(fit);
  const body = (y: number, a: number, extra: number): Point => {
    const t = torso(fit, fit.male ? y : max(y, 1.75), a, extra);
    if (fit.male || y >= 2.0) return [t[0], y, t[2]];
    const k = onProfile(skirt, max(0.35, min(y, 2.0)), a, extra + 0.02);
    return hypot(k[0], k[2]) > hypot(t[0], t[2]) ? [k[0], y, k[2]] : [t[0], y, t[2]];
  };
  const frontAngle = (u: number, y: number) => {
    const k = max(0, min(1, (yS - y) / max(0.01, yS - o.front)));
    return s * (front - da + 2 * da * u) - s * (o.cross ?? 0) * k * (front + 0.55);
  };
  const backAngle = (u: number, y: number) => {
    const k = max(0, min(1, (yS - y) / max(0.01, yS - o.back)));
    return s * (rear + da - 2 * da * u + (o.backCross ?? 0) * k * (2 * (PI - rear) + 0.2));
  };
  const nf = m.compact ? 8 : 26,
    na = m.compact ? 4 : 10,
    nb = m.compact ? 8 : 22,
    rows = nf + na + nb,
    across = m.compact ? 4 : 9,
    n = across * 2;
  const lift = (y: number) => (y < 2.25 ? 0.025 : 0) + (y < 2.0 ? 0.015 : 0);
  const columns = (i: number) => (i < across ? [i / (across - 1), 0.012] : [(n - 1 - i) / (across - 1), 0]);
  const base = rgb(o.color);
  m.surface(
    o.color,
    rows,
    (a, j) => {
      const i = Math.round((a / tau) * n) % n;
      const [u, thick] = columns(i);
      if (j <= nf) {
        const y = o.front + (yS - o.front) * (j / nf);
        return body(y, frontAngle(u, y), out + lift(y) + thick);
      }
      if (j <= nf + na) {
        const t = (j - nf) / na;
        const f = body(yS, frontAngle(u, yS), out + thick),
          b = body(yS, backAngle(u, yS), out + thick);
        return [f[0] + (b[0] - f[0]) * t, yS + 0.17 * sin(PI * t) ** 0.7 + thick, f[2] + (b[2] - f[2]) * t];
      }
      const y = yS - (yS - o.back) * ((j - nf - na) / nb);
      return body(y, backAngle(u, y), out + lift(y) + thick);
    },
    n,
    0.22,
    (p, a, j) => {
      const i = Math.round((a / tau) * n) % n;
      const [u] = columns(i);
      const t = j / rows;
      const border = 0.16 * (o.scallop ? 0.75 + 0.25 * abs(sin(t * 90)) : 1);
      const edge = min(u, 1 - u),
        end = min(j, rows - j) / 3;
      if (o.trim && (edge < border || end < 1)) return trimColor(o.trim, t * 60, edge < border ? edge / border : end);
      if (!o.field) return base;
      return o.field.length === 2 ? (o.field as (u: number, t: number) => RGB)(u, t) : (o.field as Paint)(p[0], p[1], p[2]);
    },
  );
}

/** A cape from the shoulders, flaring out behind to the ankles, with a trimmed edge. */
function cape(m: Model, fit: Fit, o: { color: string; lining: string; trim: Trim; beads?: string; bottom: number; side?: number }) {
  const rows = m.compact ? 10 : 30,
    across = m.compact ? 12 : 30,
    n = across * 2;
  const top = 3.1;
  const base = rgb(o.color),
    inside = rgb(o.lining);
  m.surface(
    o.color,
    rows,
    (a, j) => {
      const i = Math.round((a / tau) * n) % n;
      const outer = i < across;
      const u = outer ? i / (across - 1) : (n - 1 - i) / (across - 1);
      const t = j / rows;
      const y = top - (top - o.bottom) * t;
      // From the right shoulder round the back to the left, wrapping further as it falls.
      const ang = PI / 2 + 0.05 - 0.18 * t + u * (PI - 0.1 + 0.36 * t);
      const hug = torso(fit, max(y, 2.2), ang, 0.05);
      const k = min(1, t / 0.3);
      const flare = t ** 0.85;
      const fold = 1 + 0.04 * sin(u * PI * 11) * flare;
      // Wide enough to hang outside the sash and hips of any body.
      const rx = (max(0.44, fit.hip + 0.14) + 0.38 * flare) * fold,
        rz = (max(0.36, 0.44 * fit.bulk + 0.03) + 0.27 * flare) * fold;
      const wide: Point = [rx * sin(ang), y, rz * cos(ang) - 0.04];
      const p: Point = [hug[0] + (wide[0] - hug[0]) * k, y, hug[2] + (wide[2] - hug[2]) * k];
      const thick = outer ? 0.012 : 0;
      const r = hypot(p[0], p[2]) || 1;
      return [p[0] + (p[0] / r) * thick, y, p[2] + (p[2] / r) * thick];
    },
    n,
    0.25,
    (_, a, j) => {
      const i = Math.round((a / tau) * n) % n;
      const outer = i < across;
      const u = outer ? i / (across - 1) : (n - 1 - i) / (across - 1);
      const t = j / rows;
      const edge = min(u, 1 - u) * 6,
        hemline = (1 - t) * 14;
      const near = min(edge, hemline);
      if (near < 1) {
        if (o.beads && near > 0.35 && near < 0.65 && hash(floor(u * 90), j) > 0.4) return rgb(o.beads);
        return trimColor(o.trim, u * 40 + t * 30, near);
      }
      return outer ? mix(base, rgb('#ffffff'), 0.05 * hash(floor(u * 40), j)) : inside;
    },
  );
}

/** A three-tier skirt, each tier flaring to a ruffled hem with a coloured trim. */
function tiers(m: Model, fit: Fit, color: string, trim: string) {
  const profile = skirtProfile(fit);
  const steps: [number, number][] = [
    [2.0, 1.42],
    [1.46, 0.88],
    [0.92, 0.33],
  ];
  const b = rgb(color),
    t = rgb(trim);
  steps.forEach(([hi, lo], k) => {
    const rows = m.compact ? 4 : 12;
    m.surface(
      color,
      rows,
      (a, j) => {
        const f = j / rows;
        const y = lo + (hi - lo) * f;
        const p = onProfile(profile, y, a, 0.02 + 0.03 * k + (1 - f) * (0.06 + 0.05 * k));
        const ruffle = 1 + (1 - f) * 0.035 * sin(a * 18);
        return [p[0] * ruffle, y, p[2] * ruffle];
      },
      m.compact ? 64 : 160,
      0.18,
      (_, a, j) => (j < 2 ? t : mix(b, rgb('#3a3a44'), 0.12 * max(0, sin(a * 18)))),
    );
  });
}

/** A long tunic flaring over the skirt from the waist, embroidered at the hem and front edge. */
function tunic(m: Model, fit: Fit, color: string, field: Paint, trim: Trim, bottom: number) {
  const profile = skirtProfile(fit);
  const rows = m.compact ? 6 : 20;
  m.surface(
    color,
    rows,
    (a, j) => {
      const y = bottom + (2.02 - bottom) * (j / rows);
      const p = onProfile(profile, y, a, 0.05);
      const t = torso(fit, 1.8, a, 0.04);
      const k = max(0, min(1, (y - 1.75) / 0.27));
      return [p[0] + (t[0] - p[0]) * k, y, p[2] + (t[2] - p[2]) * k];
    },
    m.compact ? 64 : 144,
    0.2,
    (p, a, j) => {
      const seam = abs(((a + PI) % tau) - PI - 0.5);
      if (j < 3 || seam < 0.09) return trimColor(trim, (a / tau) * 60, j < 3 ? j / 3 : seam / 0.09);
      return field(p[0], p[1], p[2]);
    },
  );
}

/** The Sherpa woven apron with a fringe, hanging in front from the waist. */
function apron(m: Model, fit: Fit, top: number, bottom: number) {
  const rows = m.compact ? 6 : 18,
    across = m.compact ? 8 : 20;
  const colors = ['#1f9a4a', '#f2c230', '#d8323a', '#2a6ad0', '#f6efe2'];
  m.surface(
    '#ffffff',
    rows,
    (a, j) => {
      const i = Math.round((a / tau) * across * 2) % (across * 2);
      const u = i < across ? i / (across - 1) : (across * 2 - 1 - i) / (across - 1);
      const y = bottom + (top - bottom) * (j / rows);
      const p = torso(fit, y, -0.36 + 0.72 * u, 0.1 + (i < across ? 0.01 : 0));
      return p;
    },
    across * 2,
    0.12,
    (_, a, j) => {
      const u = (a / tau) * 2;
      const zig = abs(fract(u * 8 + j * 0.25) - 0.5);
      return rgb(colors[(floor(j / 3) + (zig < 0.2 ? 1 : 0)) % colors.length]);
    },
  );
  if (!m.compact)
    for (let i = 0; i < 14; i++) {
      const p = torso(fit, bottom, -0.34 + (0.68 * i) / 13, 0.11);
      m.stroke(colors[0], [at4(p, 0.008), [p[0], p[1] - 0.16, p[2] + 0.01, 0.005]], 4, 0.1);
    }
}

/** A sheathed khukuri tucked into the patuka at height y, angle a. */
function khukuri(k: Kit, y: number, a: number) {
  const s = k.at(y, a, 0.17);
  k.m.stroke('#3a2416', [[s[0] - 0.05, s[1] + 0.14, s[2], 0.04], [s[0] + 0.12, s[1] - 0.02, s[2] + 0.03, 0.05], [s[0] + 0.34, s[1] - 0.05, s[2] + 0.04, 0.045], [s[0] + 0.48, s[1] + 0.04, s[2] + 0.02, 0.02]], 8, 0.3);
  k.m.stroke('#8a5a32', [[s[0] - 0.05, s[1] + 0.14, s[2], 0.035], [s[0] - 0.14, s[1] + 0.26, s[2] - 0.01, 0.03]], 6, 0.3);
  k.m.ball('#d9a84a', s[0] + 0.48, s[1] + 0.04, s[2] + 0.02, 0.03, 0.03, 0.03, 0, 8, 0.7);
}

export const specs = {
  ...pahiranSpecs,
  ...Object.fromEntries(Object.entries(recipes).map(([name, r]) => [name, r.spec])),
} as Record<GarmentName, Spec>;
