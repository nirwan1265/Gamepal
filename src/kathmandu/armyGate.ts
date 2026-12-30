// The army gate on Kanti Path, just past Mahankal, from the owner's photo: two red
// pillars with painted reliefs, a wide tiled roof with three golden kalash, and green
// iron gates with a drive and parade ground behind. Faces +z with the gate line at z = 0.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { facade, turn } from './chaityas';
import { shade, stone } from './kantiKit';
import { signs } from './templeCarving';

const red = '#b0412f',
  deep = '#8c2a22',
  white = '#f3efe8',
  green = '#1f7a4c',
  darkGreen = '#185c3a',
  gold = '#e9b23a',
  bright = '#ffd766';
type At = ReturnType<typeof facade>;

/** Flat painted shapes on a panel, drawn a little proud of it. */
function ellipse(m: VillageMesh, at: At, x: number, y: number, z: number, a: number, b: number, c: string, tilt = 0, n = 12) {
  const p = (i: number): V => {
    const t = (i / n) * Math.PI * 2,
      u = a * Math.cos(t),
      v = b * Math.sin(t);
    return at(x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt), z);
  };
  for (let i = 0; i < n; i++) m.tri(at(x, y, z), p(i), p(i + 1), c);
}
function stroke(m: VillageMesh, at: At, pts: number[][], w: number, z: number, c: string) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1],
      [u, v] = pts[i],
      l = Math.hypot(u - a, v - b) || 1,
      nx = (-(v - b) / l) * w,
      ny = ((u - a) / l) * w;
    m.quad(at(a + nx, b + ny, z), at(a - nx, b - ny, z), at(u - nx, v - ny, z), at(u + nx, v + ny, z), c);
  }
}
/** Lotus, golden kalash with blue fish, cow, bird on a flowering branch and a cloud. */
function paintedPanel(m: VillageMesh, at: At, s: number, y: number) {
  const z = 0.04;
  // Lotus and its buds.
  stroke(m, at, [[0, y + 0.1], [0, y + 0.55]], 0.02, z, '#5b8f4b');
  for (const k of [-1, 1]) {
    stroke(m, at, [[0, y + 0.12], [k * 0.3, y + 0.2], [k * 0.42, y + 0.38]], 0.015, z, '#5b8f4b');
    ellipse(m, at, k * 0.43, y + 0.46, z, 0.06, 0.14, '#e0656f', -k * 0.35);
  }
  for (let i = -3; i <= 3; i++) ellipse(m, at, i * 0.1, y + 0.72 - Math.abs(i) * 0.035, z + 0.004 * (4 - Math.abs(i)), 0.085, 0.24, i % 2 ? '#ec7f86' : '#d9515f', -i * 0.3);
  // Kalash.
  const k0 = y + 0.95;
  ellipse(m, at, 0, k0 + 0.32, z + 0.02, 0.27, 0.32, gold);
  ellipse(m, at, 0, k0 + 0.32, z + 0.025, 0.17, 0.22, '#c98a22');
  for (let i = 0; i < 6; i++) ellipse(m, at, 0.1 * Math.cos(i * 1.05), k0 + 0.32 + 0.13 * Math.sin(i * 1.05), z + 0.03, 0.03, 0.03, bright, 0, 6);
  for (const [dy, a, b, c] of [
    [0.62, 0.13, 0.05, '#c98a22'],
    [0.74, 0.22, 0.05, bright],
    [0.86, 0.19, 0.05, '#6b3b22'],
    [0.96, 0.23, 0.05, '#c08a5a'],
    [1.06, 0.2, 0.05, '#6b3b22'],
    [1.16, 0.12, 0.05, '#c08a5a'],
  ] as const)
    ellipse(m, at, 0, k0 + dy, z + 0.02, a, b, c);
  for (const k of [-1, 1]) {
    // Fish curling up either side, with a gold ribbon and flowers above.
    stroke(m, at, [[k * 0.18, k0 + 0.05], [k * 0.34, k0 + 0.16], [k * 0.39, k0 + 0.36], [k * 0.31, k0 + 0.5]], 0.065, z + 0.015, '#2f86bd');
    ellipse(m, at, k * 0.3, k0 + 0.54, z + 0.02, 0.09, 0.075, '#2f86bd');
    ellipse(m, at, k * 0.31, k0 + 0.56, z + 0.024, 0.02, 0.02, white, 0, 6);
    ellipse(m, at, k * 0.14, k0 + 0.0, z + 0.02, 0.13, 0.05, '#2f86bd', k * 0.5);
    stroke(m, at, [[k * 0.2, k0 + 0.72], [k * 0.38, k0 + 0.8], [k * 0.46, k0 + 0.68]], 0.035, z + 0.01, gold);
    for (const [u, v] of [
      [0.4, 0.94],
      [0.32, 0.62],
    ]) {
      for (let i = 0; i < 5; i++) ellipse(m, at, k * u + 0.05 * Math.cos(i * 1.26), k0 + v + 0.05 * Math.sin(i * 1.26), z + 0.02, 0.035, 0.035, bright, 0, 6);
      ellipse(m, at, k * u, k0 + v, z + 0.026, 0.025, 0.025, '#b5482c', 0, 6);
    }
  }
  // Grey cow on a strip of ground, both cows facing the gate.
  const c0 = y + 2.75,
    f = -s;
  ellipse(m, at, 0, c0 - 0.02, z, 0.42, 0.05, '#9aa09a');
  ellipse(m, at, 0, c0 + 0.36, z + 0.02, 0.3, 0.15, '#9aa1a3');
  for (const u of [-0.23, -0.14, 0.13, 0.22]) m.quad(at(u - 0.028, c0, z + 0.015), at(u + 0.028, c0, z + 0.015), at(u + 0.034, c0 + 0.32, z + 0.015), at(u - 0.034, c0 + 0.32, z + 0.015), '#838b8d');
  ellipse(m, at, f * 0.27, c0 + 0.47, z + 0.025, 0.11, 0.1, '#8d9597', f * 0.7);
  ellipse(m, at, f * 0.37, c0 + 0.52, z + 0.03, 0.1, 0.065, '#a5acae', -f * 0.4);
  for (const k of [-1, 1]) stroke(m, at, [[f * 0.33 + k * 0.03, c0 + 0.58], [f * 0.34 + k * 0.08, c0 + 0.69]], 0.012, z + 0.03, '#4d5254');
  stroke(m, at, [[-f * 0.28, c0 + 0.44], [-f * 0.36, c0 + 0.3], [-f * 0.35, c0 + 0.12]], 0.014, z + 0.02, '#6d7577');
  ellipse(m, at, -f * 0.12, c0 + 0.2, z + 0.03, 0.06, 0.045, '#d98d8c');
  // Black bird on a branch with orange flowers.
  const b0 = y + 3.85;
  stroke(m, at, [[f * 0.36, b0 - 0.06], [0, b0], [-f * 0.38, b0 + 0.13]], 0.018, z, '#7a5a34');
  ellipse(m, at, f * 0.08, b0 + 0.2, z + 0.02, 0.17, 0.09, '#26262b', f * 0.75);
  ellipse(m, at, f * 0.17, b0 + 0.36, z + 0.025, 0.065, 0.06, '#26262b');
  m.tri(at(f * 0.22, b0 + 0.39, z + 0.03), at(f * 0.22, b0 + 0.33, z + 0.03), at(f * 0.32, b0 + 0.35, z + 0.03), gold);
  for (let i = 0; i < 6; i++) ellipse(m, at, -f * (0.16 + 0.05 * i), b0 + 0.12 + 0.05 * (i % 3), z + 0.02, 0.035, 0.07, i % 2 ? '#e0672d' : '#6d9b4c', -f * 0.7);
  for (let i = 0; i < 4; i++) ellipse(m, at, f * (0.02 + 0.09 * i), b0 + 0.62 + 0.03 * i, z, 0.09, 0.035, '#b9bdbb', f * 0.35);
}
/** A seated figure in a turban on a blue ground at the head of each pillar. */
function seatedFigure(m: VillageMesh, y: number) {
  const z = 0.68;
  const skin = '#c98f68';
  m.box(0, y, z + 0.1, 0.9, 0.12, 0.26, '#c23a2e');
  for (const s of signs) {
    m.branch([s * 0.08, y + 0.26, z + 0.08], [s * 0.38, y + 0.2, z + 0.16], 0.11, 0.09, '#b7332b');
    m.branch([s * 0.38, y + 0.18, z + 0.16], [-s * 0.02, y + 0.16, z + 0.24], 0.08, 0.06, '#b7332b');
    m.branch([s * 0.19, y + 0.68, z + 0.08], [s * 0.36, y + 0.46, z + 0.16], 0.07, 0.055, skin);
    m.branch([s * 0.36, y + 0.46, z + 0.16], [s * 0.3, y + 0.74, z + 0.22], 0.05, 0.045, skin);
    m.crown(s * 0.3, y + 0.8, z + 0.22, 0.065, skin);
    m.crown(s * 0.055, y + 0.98, z + 0.27, 0.022, '#241c1c');
  }
  m.branch([0, y + 0.22, z + 0.08], [0, y + 0.72, z + 0.08], 0.21, 0.17, '#d9a03a');
  m.crown(0, y + 0.95, z + 0.13, 0.16, skin);
  m.crown(0, y + 1.1, z + 0.1, 0.2, white);
  m.crown(0, y + 1.23, z + 0.12, 0.1, bright);
  m.branch([-0.12, y + 0.7, z + 0.24], [0.14, y + 0.36, z + 0.25], 0.03, 0.03, '#b7332b');
}
function hexagram(m: VillageMesh, x: number, y: number, z: number, r: number, plate: boolean) {
  if (plate) m.box(x, y - r * 1.25, z - 0.05, r * 2.5, r * 2.5, 0.07, '#12854c');
  for (const flip of [1, -1])
    m.tri([x - r * 0.87, y - r * 0.5 * flip, z], [x + r * 0.87, y - r * 0.5 * flip, z], [x, y + r * flip, z], '#c4242b');
  // The gold trident and crossed blades in the middle, drawn simply.
  const at = facade(x, 0, 0);
  stroke(m, at, [[0, y - r * 0.42], [0, y + r * 0.45]], r * 0.05, z + 0.012, bright);
  stroke(m, at, [[-r * 0.24, y + r * 0.4], [-r * 0.2, y + r * 0.08], [r * 0.2, y + r * 0.08], [r * 0.24, y + r * 0.4]], r * 0.045, z + 0.012, bright);
  for (const s of signs) stroke(m, at, [[-s * r * 0.34, y - r * 0.32], [s * r * 0.3, y - r * 0.02]], r * 0.05, z + 0.014, gold);
}

export function armyGateway() {
  const m = villageMesh(true);
  const px = 5.1; // pillar centres
  for (const s of signs) {
    const x = s * px;
    m.box(x, 0, 0, 1.9, 0.34, 1.7, '#7d9b72', '#93ad87');
    m.box(x, 0.34, 0, 1.54, 5.05, 1.34, red);
    // White painted panel on the front and back, framed.
    for (const side of [0, 2]) {
      const at = facade(x, 0, side);
      const zz = side ? -0.7 : 0.7;
      m.box(x, 0.46, zz, 1.26, 4.75, 0.06, white);
      for (const k of signs) m.box(x + k * 0.66, 0.4, zz, 0.06, 4.9, 0.09, deep);
      if (side === 0) paintedPanel(m, (u, v, d) => at(u, v, d + 0.7), s, 0.48);
    }
    // Capital, garland band, then the blue niche with its figure.
    for (const [y, w, h, c] of [
      [5.39, 1.75, 0.1, white],
      [5.49, 1.62, 0.12, red],
      [5.61, 1.86, 0.1, white],
      [5.71, 1.5, 0.7, red],
      [6.41, 1.74, 0.1, white],
      [6.51, 1.94, 0.1, red],
      [6.61, 2.02, 0.08, white],
    ] as const)
      m.box(x, y, 0, w, h, w - 0.2, c);
    m.box(x, 5.78, 0.66, 1.14, 0.56, 0.05, '#c0523c');
    for (let i = -6; i <= 6; i++) m.crown(x + i * 0.075, 5.98 + 0.004 * i * i * 1.6, 0.71, 0.05, i % 2 ? bright : '#7fa04a');
    m.box(x, 6.69, 0, 1.36, 1.5, 1.2, '#e8e2d6');
    m.box(x, 6.75, 0.62, 1.14, 1.38, 0.04, '#58a5bd');
    const figure = villageMesh(true);
    seatedFigure(figure, 6.79);
    const mesh = figure.vertices();
    for (let i = 0; i < mesh.length; i += 33) {
      const v = (k: number): V => [mesh[i + k * 11] + x, mesh[i + k * 11 + 1], mesh[i + k * 11 + 2]];
      const hex = '#' + [6, 7, 8].map((k) => Math.round(mesh[i + k] * 255).toString(16).padStart(2, '0')).join('');
      m.tri(v(0), v(1), v(2), hex);
    }
    m.box(x - s * 0.73, 6.69, 0, 0.12, 1.5, 1.1, '#2d7b55');
  }
  // Lintel: white and red mouldings and a deep red frieze with nine blue medallions.
  m.box(0, 8.0, 0, 8.7, 0.34, 1.05, red);
  for (const [y, w, h, d, c] of [
    [8.19, 12.0, 0.13, 1.6, white],
    [8.32, 12.4, 0.2, 1.8, '#c63c30'],
    [8.52, 12.8, 0.12, 2.0, white],
    [8.64, 12.0, 1.05, 1.5, deep],
  ] as const)
    m.box(0, y, 0, w, h, d, c);
  for (const side of [0, 2]) {
    const at = facade(0, 0, side);
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.22 + Math.sign(i) * 0.25;
      if (!i) {
        // Crossed blades in the middle of the frieze.
        for (const s of signs) stroke(m, at, [[-s * 0.3, 8.95], [s * 0.3, 9.4]], 0.04, 0.78, '#4b2320');
        ellipse(m, at, 0, 9.17, 0.785, 0.12, 0.12, '#4b2320');
        continue;
      }
      ellipse(m, at, x, 9.16, 0.765, 0.33, 0.33, gold, 0, 18);
      ellipse(m, at, x, 9.16, 0.775, 0.28, 0.28, '#3f7f98', 0, 18);
      for (let k = 0; k < 5; k++) stroke(m, at, [[x, 9.16], [x + 0.2 * Math.cos(k * 1.26 + i), 9.16 + 0.2 * Math.sin(k * 1.26 + i)]], 0.022, 0.785, '#cdb26a');
      ellipse(m, at, x, 9.16, 0.79, 0.07, 0.07, '#cdb26a', 0, 8);
    }
  }
  // The wide roof: pale sloping soffit, dark timber edge, rows of tiles and upturned corners.
  const hx = 8.6,
    hz = 3.0,
    y0 = 10.3,
    ry = 11.15,
    rx = 6.6;
  const lift = (k: number) => 0.28 * Math.abs(k) ** 8;
  for (const s of signs) {
    const n = 44;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 - 1,
        b = ((i + 1) / n) * 2 - 1;
      const c = ['#7c3f33', '#6d352b', '#8a4a3b'][i % 3];
      m.quad([a * hx, y0 + lift(a), s * hz], [b * hx, y0 + lift(b), s * hz], [b * rx, ry, 0], [a * rx, ry, 0], c);
      m.branch([a * hx, y0 + 0.03 + lift(a), s * hz], [a * rx, ry + 0.03, 0], 0.045, 0.04, '#93503f');
      m.quad([a * hx, y0 - 0.2 + lift(a), s * hz], [b * hx, y0 - 0.2 + lift(b), s * hz], [b * hx, y0 + lift(b), s * hz], [a * hx, y0 + lift(a), s * hz], '#54302a');
      m.quad([a * hx, y0 - 0.2 + lift(a), s * hz], [b * hx, y0 - 0.2 + lift(b), s * hz], [b * 6, 9.62, s * 0.76], [a * 6, 9.62, s * 0.76], '#ddd3c4');
    }
    // Hipped ends.
    m.quad([s * hx, y0 + lift(1), hz], [s * hx, y0 + lift(1), -hz], [s * rx, ry, 0], [s * rx, ry, 0], '#73392e');
    m.quad([s * hx, y0 - 0.2 + lift(1), hz], [s * hx, y0 - 0.2 + lift(1), -hz], [s * hx, y0 + lift(1), -hz], [s * hx, y0 + lift(1), hz], '#54302a');
    m.quad([s * hx, y0 - 0.2 + lift(1), hz], [s * hx, y0 - 0.2 + lift(1), -hz], [s * 6, 9.62, -0.76], [s * 6, 9.62, 0.76], '#cfc4b3');
    for (const t of signs) {
      m.branch([s * rx, ry + 0.05, 0], [s * hx, y0 + 0.08 + lift(1), t * hz], 0.09, 0.1, '#54302a');
      m.branch([s * hx, y0 + lift(1), t * hz], [s * (hx + 0.2), y0 + 0.62, t * (hz + 0.15)], 0.1, 0.03, '#54302a');
    }
  }
  m.box(0, ry - 0.03, 0, 2 * rx, 0.16, 0.26, '#54302a');
  m.box(0, ry, 0, 1.9, 0.42, 1.0, '#c63c30');
  m.box(0, ry + 0.42, 0, 2.05, 0.08, 1.12, white);
  for (const i of [-1, 0, 1]) {
    const k = i ? 0.85 : 1.1;
    turn(m, i * 0.62, ry + 0.5, 0, 0.16 * k, [
      [0.1 * k, 0.24 * k, gold],
      [0.2 * k, 0.2 * k, bright],
      [0.1 * k, 0.09 * k, gold],
      [0.07 * k, 0.17 * k, bright],
      [0.12 * k, 0.07 * k, gold],
      [0.34 * k, 0.01, bright],
    ], 12);
  }
  // Green iron double gates, side wickets, and the rough stone posts at each end.
  const bars = (x0: number, x1: number, h: number, z = 0) => {
    const w = x1 - x0,
      c = (x0 + x1) / 2;
    for (const y of [0.14, 0.95, h - 0.08]) m.box(c, y, z, w, 0.09, 0.08, green);
    const n = Math.round(w / 0.17);
    for (let i = 0; i <= n; i++) m.box(x0 + (i * w) / n, 0.14, z, i % n ? 0.045 : 0.1, h - 0.14, i % n ? 0.045 : 0.1, i % 2 ? green : darkGreen);
  };
  for (const s of signs) {
    const [a, b] = s < 0 ? [-4.25, -0.06] : [0.06, 4.25];
    bars(a, b, 3.5);
    hexagram(m, s * 2.1, 2.05, 0.12, 0.56, true);
    const [c, d] = s < 0 ? [-7.5, -6.15] : [6.15, 7.5];
    bars(c, d, 2.5);
    hexagram(m, (c + d) / 2, 1.4, 0.1, 0.24, false);
    // Coursed stone post.
    for (let k = 0; k < 13; k++) {
      m.box(s * 8.15, k * 0.36, 0, 1.12 - (k % 2) * 0.05, 0.34, 1.12 - (k % 2) * 0.05, ['#a5917f', '#8f8172', '#b19d8a', '#9b8875'][k % 4]);
      m.box(s * 8.15, k * 0.36 + 0.33, 0, 1.0, 0.04, 1.0, '#d0c4b3');
    }
    m.box(s * 8.15, 4.68, 0, 1.4, 0.2, 1.4, '#8a7c6e');
    m.box(s * 8.15, 4.88, 0, 1.1, 0.14, 1.1, '#a5917f');
  }
  // A sentry box and the sentry, inside the gate.
  m.box(-5.6, 0, -4.2, 1.5, 2.5, 1.5, '#c63c30');
  m.box(-5.6, 0.2, -3.42, 1.0, 2.0, 0.06, '#2a2a2c');
  for (const y of [0.4, 1.3]) m.box(-5.6, y, -4.2, 1.54, 0.45, 1.54, white);
  m.box(-5.6, 2.5, -4.2, 1.9, 0.14, 1.9, darkGreen);
  const gx = -1.1,
    gz = -1.6;
  for (const s of signs) {
    m.branch([gx + s * 0.1, 0.1, gz], [gx + s * 0.09, 0.88, gz], 0.085, 0.11, '#4b5638');
    m.box(gx + s * 0.1, 0, gz + 0.04, 0.15, 0.12, 0.3, '#1d1c1c');
    m.branch([gx + s * 0.2, 1.4, gz], [gx + s * 0.25, 0.98, gz + 0.12], 0.06, 0.05, '#59643f');
    m.crown(gx + s * 0.2, 0.95, gz + 0.17, 0.055, '#a9754f');
  }
  m.branch([gx, 0.85, gz], [gx, 1.45, gz], 0.19, 0.2, '#59643f');
  m.box(gx, 0.86, gz, 0.4, 0.08, 0.28, '#26231d');
  m.crown(gx, 1.63, gz + 0.01, 0.13, '#a9754f');
  m.crown(gx, 1.74, gz, 0.15, '#3d4a2e');
  return m.vertices();
}

/** The green iron fence with gilded tips along the pavement: one 8 m bay centred on x = 0. */
export function paradeFence() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 8, 0.52, 0.4, '#9c9184', '#b3a899');
  for (const y of [0.66, 2.15]) m.box(0, y, 0, 8, 0.07, 0.07, darkGreen);
  for (let i = 0; i < 40; i++) {
    const x = -3.9 + i * 0.2;
    m.box(x, 0.52, 0, 0.045, 1.95, 0.045, i % 2 ? '#2f5d4c' : '#274d40');
    m.box(x, 2.47, 0, 0.07, 0.07, 0.07, '#b9702c');
    m.tri([x - 0.05, 2.54, 0], [x + 0.05, 2.54, 0], [x, 2.74, 0], '#d98f3c');
  }
  // Shallow arches of flat bar across each half.
  for (const c of [-2, 2])
    for (let i = 0; i < 8; i++) {
      const p = (k: number): V => [c - 1.9 + (3.8 * k) / 8, 1.35 + 0.72 * Math.sin((k / 8) * Math.PI), 0.04];
      m.branch(p(i), p(i + 1), 0.025, 0.025, '#2f5d4c');
    }
  // Brick and stone post at the left end.
  for (let k = 0; k < 9; k++) m.box(-4, k * 0.34, 0, 0.82 - (k % 2) * 0.04, 0.34, 0.82 - (k % 2) * 0.04, ['#a08a78', '#8c7c6e', '#b09a87'][k % 3]);
  m.box(-4, 3.06, 0, 1.05, 0.16, 1.05, '#8a7c6e');
  for (let k = 0; k < 4; k++) m.box(-4.3 + k * 0.2, 3.22, 0.3, 0.12, 0.18, 0.3, '#a5917f');
  m.box(-4, 3.4, 0, 0.95, 0.1, 0.95, '#8a7c6e');
  return m.vertices();
}

/** Behind the gate: the drive, lawns, a low stand and a half-built block with its crane. */
export function paradeDrive() {
  const m = villageMesh(true);
  for (let i = 0; i < 8; i++) {
    m.box(0, -0.06, -4 - i * 6, 9, 0.1, 6, '#8b8782');
    for (const s of signs) {
      m.box(s * 4.6, 0, -4 - i * 6, 0.24, 0.16, 6, i % 2 ? '#e9e6df' : '#c63c30');
      m.box(s * 13, -0.06, -4 - i * 6, 16.6, 0.11, 6, i % 2 ? '#7d9a4b' : '#87a453');
    }
  }
  // Covered stand on the left.
  m.box(-16, 0, -22, 8, 0.5, 20, '#b9ad9d');
  for (let k = 0; k < 3; k++) m.box(-17 - k, 0.5 + k * 0.45, -22, 6 - 2 * k, 0.45, 20, '#cdbfa9');
  for (let i = 0; i < 6; i++) for (const x of [-12.3, -19.7]) m.branch([x, 0, -13 - i * 3.6], [x, 4.4, -13 - i * 3.6], 0.09, 0.09, '#2d7b55');
  m.quad([-11.8, 4.2, -11.5], [-11.8, 4.2, -32.5], [-20.4, 5.3, -32.5], [-20.4, 5.3, -11.5], '#1f7a4c');
  return m.vertices();
}
/** The unfinished tower beyond the parade ground, with green netting and a red crane. */
export function craneBlock() {
  const m = villageMesh(true);
  for (let k = 0; k < 9; k++) {
    m.box(0, k * 3.3, 0, 34, 0.42, 18, '#a39c93', '#b7b0a6');
    for (let i = 0; i < 9; i++) for (const z of [-8, 8]) m.box(-16 + i * 4, k * 3.3, z, 0.6, 3.3, 0.6, '#8f877e');
    if (k < 8) m.box(0, k * 3.3 + 0.4, -2, 30, 2.8, 8, '#5d5751');
    if (k > 5) for (const z of [-9.1, 9.1]) for (let i = 0; i < 8; i++) if ((i + k) % 5) m.box(-14.9 + i * 4.25, k * 3.3 + 0.3, z, 4.1, 3, 0.08, i % 2 ? '#3a8f6b' : '#2f7d5c');
  }
  for (let i = 0; i < 26; i++) m.box(-16 + i * 1.28, 29.7, 7.5, 0.07, 2.2, 0.07, '#6d5a4a');
  const crane = '#d0432f';
  for (let i = 0; i < 14; i++) {
    const y = i * 3.1;
    for (const s of signs) {
      m.branch([-8 + s * 0.7, y, 11], [-8 + s * 0.7, y + 3.1, 11], 0.12, 0.12, crane);
      m.branch([-8 - s * 0.7, y, 11], [-8 + s * 0.7, y + 3.1, 11], 0.06, 0.06, crane);
    }
  }
  for (let i = -4; i < 12; i++) {
    const x = -8 + i * 2.2;
    m.branch([x, 43, 11], [x + 2.2, 43, 11], 0.13, 0.13, crane);
    m.branch([x, 44.4, 11], [x + 2.2, 44.4, 11], 0.1, 0.1, crane);
    m.branch([x, 43, 11], [x + 1.1, 44.4, 11], 0.06, 0.06, crane);
    m.branch([x + 1.1, 44.4, 11], [x + 2.2, 43, 11], 0.06, 0.06, crane);
  }
  m.branch([-8, 43, 11], [-8, 48, 11], 0.3, 0.1, crane);
  for (const x of [-15, 14]) m.branch([-8, 48, 11], [x, 44.4, 11], 0.05, 0.05, '#6d2a20');
  m.box(-15.5, 41.4, 11, 2.4, 2, 1.4, '#8d867d');
  m.box(-8, 41, 12.2, 1.6, 1.8, 1.4, shade, stone);
  return m.vertices();
}
