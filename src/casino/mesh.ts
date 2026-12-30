import { villageMesh, type VillageMesh, type V } from '../lounge/mesh';
import { letters } from '../kathmandu/shops';
import { gap } from '../world/exitDoor';
import { deskX, arcadeZ, barZ, slots, exit, type Station } from './floor';

const gold = '#e9a044',
  light = '#fff2ad',
  white = '#fff3e6',
  wine = '#741332',
  wood = '#462034',
  black = '#151127',
  blue = '#2bdfff',
  pink = '#ff467a',
  jade = '#087366',
  tau = Math.PI * 2;
function disk(m: VillageMesh, x: number, y: number, z: number, r: number, d: number, c: string, depth = 1) {
  const p = (i: number, h: number): V => [
    x + r * Math.cos((i * tau) / 32),
    h,
    z + depth * r * Math.sin((i * tau) / 32),
  ];
  for (let i = 0; i < 32; i++) {
    m.tri([x, y + d, z], p(i + 1, y + d), p(i, y + d), c);
    m.quad(p(i, y), p(i, y + d), p(i + 1, y + d), p(i + 1, y), c);
  }
}
function star(m: VillageMesh, x: number, y: number, z: number, size: number, c: string, n = 5) {
  const p = (i: number): V => [
    x + Math.sin((i * Math.PI) / n) * size * (i % 2 ? 0.42 : 1),
    y + Math.cos((i * Math.PI) / n) * size * (i % 2 ? 0.42 : 1),
    z,
  ];
  for (let i = 0; i < n * 2; i++) m.tri([x, y, z], p(i), p(i + 1), c);
}
export function hall() {
  const m = villageMesh(true);
  for (const side of [-1, 1]) {
    const x = side * 9.65;
    // Inlaid stone gallery above the open arches.
    m.box(x, 6.42, 39.5, 1.85, 3.56, 59.8, '#a26343');
    for (const y of [6.39, 6.55, 7.14, 9.41]) {
      m.box(x, y, 39.5, 2.04, 0.12, 60, gold);
      m.box(x, y + 0.12, 39.5, 2.05, 0.053, 60, light);
    }
    for (let i = 0; i < 44; i++) {
      const z = 10.5 + i * 1.35;
      m.box(x, 7.38, z, 1.91, 1.9, 1.16, wood);
      m.box(x, 7.48, z, 1.94, 1.69, 0.85, wine);
      m.box(x, 7.64, z, 1.98, 1.28, 0.12, gold);
    }
    for (let i = 1; i < arcadeZ.length; i++) {
      const left = arcadeZ[i - 1],
        span = arcadeZ[i] - left;
      const pt = (a: number, h: number): V => [
        x,
        3.58 + 2.73 * Math.sin(a) + h,
        left + span * (1 - Math.cos(a)) * 0.5,
      ];
      for (let k = 0; k < 20; k++) {
        const a = (k * Math.PI) / 20,
          b = ((k + 1) * Math.PI) / 20;
        const p = pt(a, 0),
          q = pt(b, 0);
        m.quad(p, q, [x, 6.49, q[2]], [x, 6.49, p[2]], '#f0c485');
        m.branch(p, q, 0.15, 0.15, gold);
        m.branch(pt(a, -0.19), pt(b, -0.19), 0.046, 0.046, light);
      }
    }
    // Walnut fluting, brass pendant lamps and illuminated marble ledges.
    const cx = side * deskX[2];
    m.box(cx, 0, -2.26, 8, 5.53, 0.25, black);
    m.box(cx, 0, 0, 7.8, 1.01, 0.73, wood);
    for (let i = -32; i <= 32; i++) {
      const x = cx + i * 0.119;
      m.box(x, 0, -2.1, 0.069, 5.44, 0.11, i % 4 ? '#81462c' : '#b97549');
      m.box(x, 0.11, 0.385, 0.073, 0.81, 0.059, '#985735');
    }
    for (const y of [0.04, 0.91, 1.04]) m.box(cx, y, 0, 7.88, 0.09, 0.9, y === 0.91 ? light : gold);
    m.box(cx, 0.98, 0, 7.94, 0.08, 0.98, black);
    m.box(cx, 2.75, -1.92, 7.55, 0.87, 0.23, black);
    letters(m, side > 0 ? 'RECEPTION' : 'CHIP EXCHANGE', 2.94, -1.78, 0.48, light, cx);
    for (const [i, d] of deskX.entries()) {
      const x = d * side;
      m.box(x + 0.36, 1.12, 0, 0.32, 0.25, 0.09, black);
      m.box(x + 0.36, 1.16, 0.05, 0.27, 0.16, 0.01, side < 0 || !i ? jade : wine);
      letters(m, String(i + 1), 1.17, 0.067, 0.13, light, x + 0.36);
      const y = 3.96 + 0.29 * Math.cos(i * 4);
      m.branch([x, y, 0], [x, 9.75, 0], 0.017, 0.017, gold);
      m.crown(x, y, 0, 0.28, gold);
      m.crown(x, y - 0.14, 0, 0.21, light);
      if (side < 0) {
        for (let j = 0; j < 3; j++)
          for (let k = 0; k < 4 + j; k++)
            disk(m, x - 0.41 + j * 0.19, 1.131 + k * 0.032, 0, 0.082, 0.03, [jade, pink, blue][j]);
      } else if (i === 0) {
        m.branch([x - 0.44, 1.13, 0], [x - 0.44, 1.45, 0], 0.13, 0.081, black);
        for (let j = -2; j <= 2; j++) {
          const tip: V = [x - 0.44 + 0.095 * j, 1.81 - 0.078 * Math.abs(j), 0.06 * Math.sin(j)];
          m.branch([x - 0.44, 1.41, 0], tip, 0.013, 0.008, jade);
          m.crown(...tip, 0.086, j % 2 ? white : '#ff9676');
        }
      }
    }
  }
  m.box(0, -0.4, 39, 66, 0.4, 90, wine);
  m.quad([-33, 10, -5], [33, 10, -5], [33, 10, 83], [-33, 10, 83], '#52203a');
  for (const side of [-1, 1]) {
    m.box(side * 32.6, 0, 39, 1, 10, 89, wood);
    for (const y of [0.21, 3.4, 6.8, 9.23]) m.box(side * 32, y, 39, 0.2, 0.12, 89, gold);
    for (let j = 0; j < 10; j++) {
      const x = side * (2.4 + 3.2 * j);
      m.box(x, 9.74, 39, 0.22, 0.25, 89, gold);
      m.box(x, 9.692, 39, 0.076, 0.05, 89, light);
    }
    for (let i = 0; i < 13; i++) {
      const z = 1 + i * 6.5;
      m.box(side * 31.9, 0, z, 0.46, 10, 0.95, black);
      for (const y of [0.33, 3.48, 6.6, 9.38]) m.box(side * 31.86, y, z, 0.57, 0.18, 1.23, gold);
      m.box(side * 31.54, 1, z, 0.11, 5.4, 0.21, light);
      // Gilt fluting and a scalloped fan on each velvet wall panel.
      const wx = side * 31.93;
      m.box(wx, 1.05, z + 3.2, 0.16, 5.55, 5.55, wine);
      for (let j = -6; j <= 6; j++) {
        const a = j * 0.199,
          r = 2.59 - 0.16 * (j % 2);
        const ray = (offset: number, length: number): V => [
          side * 31.81,
          2.15 + length * Math.cos(a + offset),
          z + 3.2 + length * Math.sin(a + offset),
        ];
        m.quad(ray(-0.045, 0.18), ray(-0.072, r), ray(0.072, r), ray(0.045, 0.18), j % 2 ? '#ad5836' : gold);
        m.tri(ray(0, 0.23), ray(-0.035, r - 0.12), ray(0.035, r - 0.12), j % 2 ? gold : light);
      }
      for (const k of [-1, 1]) {
        m.box(side * 31.78, 1, z + 3.2 + k * 2.78, 0.19, 5.7, 0.055, gold);
        m.box(side * 31.75, 1.36, z + 3.2 + k * 2.66, 0.2, 5, 0.042, light);
      }
      for (const y of [1.03, 5.36, 5.52, 6.58]) m.box(side * 31.81, y, z + 3.2, 0.21, 0.06, 5.57, gold);
    }
  }
  for (let i = -1; i < 20; i++) {
    const z = i * 4.32;
    m.box(0, 9.68, z, 65, 0.32, 0.15, gold);
    m.box(0, 9.61, z, 65, 0.079, 0.061, light);
    for (let j = -9; j <= 9; j++) m.box(j * 3.2, 9.93, z + 2.16, 2.83, 0.048, 3.86, '#904134');
  }
  // The front wall, with a gap for the exit door (src/world/exitDoor.ts).
  const half = gap.half * exit.size,
    top = gap.height * exit.size;
  for (const side of [-1, 1]) m.box(side * (33 + half) * 0.5, 0, -4.8, 33 - half, 10, 0.7, wood);
  m.box(0, top, -4.8, half * 2, 10 - top, 0.7, wood);
  for (let k = -10; k <= 10; k++) {
    if (!k) continue;
    m.box(k * 3, 0, -4.35, 0.18, 10, 0.18, gold);
    m.box(k * 3, 1.1, -4.23, 0.061, 7.8, 0.09, light);
  }
  m.box(0, 0, barZ + 4, 66, 10, 0.65, wood);
  for (let i = -20; i <= 20; i++) {
    m.box(i * 1.56, 0.1, barZ + 3.6, 0.15, 9.9, 0.18, gold);
    m.box(i * 1.56, 2, barZ + 3.46, 0.06, 5, 0.08, light);
  }
  return m.vertices();
}
export function marquee() {
  // Faces local +Z. A fan of gold blades frames the crown jewel.
  const m = villageMesh(true);
  for (let j = -12; j <= 12; j++) {
    const a = j * 0.105;
    const pt = (r: number, t: number, z: number): V => [r * Math.sin(t), 5.76 + r * Math.cos(t), z];
    const l = 3.32 - (j % 2 ? 0.48 : 0);
    m.quad(pt(0.42, a - 0.02, 0), pt(l, a - 0.04, 0), pt(l, a + 0.04, 0), pt(0.42, a + 0.02, 0), gold);
    m.tri(pt(0.49, a, 0.01), pt(l - 0.12, a - 0.014, 0.01), pt(l - 0.12, a + 0.014, 0.01), light);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      m.box(s * (5.62 - j * 0.21), 5.11 + j * 0.3, 0, 3.15, 0.19, 0.22, gold);
      m.box(s * (5.62 - j * 0.21), 5.16 + j * 0.3, 0.12, 3.03, 0.059, 0.05, light);
    }
    m.box(s * 4.37, 6, 0, 0.05, 4, 0.1, gold);
  }
  m.box(0, 4.65, 0, 9.7, 2.06, 0.35, gold);
  m.box(0, 4.74, 0.19, 9.49, 1.86, 0.086, black);
  for (const y of [4.81, 6.51])
    for (let i = -22; i <= 22; i++) m.box(i * 0.21, y, 0.25, 0.075, 0.076, 0.046, light);
  letters(m, 'SOLTINI', 5.43, 0.26, 0.91, light);
  letters(m, 'C A S I N O', 4.96, 0.26, 0.287, pink);
  for (const s of [-1, 1]) star(m, s * 3.94, 5.71, 0.25, 0.49, gold, 4);
  star(m, 0, 7.51, 0.1, 0.84, wine, 4);
  star(m, 0, 7.51, 0.125, 0.584, light, 4);
  return m.vertices();
}
export function chandelier() {
  const m = villageMesh(true);
  m.branch([0, 8.8, 0], [0, 10, 0], 0.054, 0.06, gold);
  for (const [r, y, n] of [
    [1.54, 8.34, 28],
    [1.15, 7.87, 21],
    [0.72, 7.43, 14],
    [0.38, 7, 9],
  ]) {
    disk(m, 0, y, 0, r, 0.13, gold);
    disk(m, 0, y - 0.048, 0, r - 0.055, 0.049, light);
    for (let i = 0; i < n; i++) {
      const x = Math.sin((tau * i) / n) * r,
        z = Math.cos((tau * i) / n) * r;
      m.box(x, y - 0.63, z, 0.089, 0.649, 0.089, i % 2 ? light : '#ffd9af');
      m.crown(x, y - 0.61, z, 0.116, light);
    }
  }
  for (let i = 0; i < 6; i++)
    m.branch(
      [0, 9.25, 0],
      [1.5 * Math.cos((tau * i) / 6), 8.44, 1.5 * Math.sin((tau * i) / 6)],
      0.038,
      0.038,
      gold,
    );
  return m.vertices();
}
function seat(m: VillageMesh, x: number, z: number) {
  disk(m, x, 0.01, z, 0.33, 0.04, black);
  m.box(x, 0.03, z, 0.104, 0.43, 0.104, gold);
  disk(m, x, 0.433, z, 0.319, 0.075, gold);
  disk(m, x, 0.485, z, 0.32, 0.121, wine);
  m.box(x, 0.55, z + 0.296, 0.49, 0.48, 0.103, wood);
  m.box(x, 0.61, z + 0.294, 0.55, 0.47, 0.146, wine);
  m.box(x, 1.08, z + 0.29, 0.51, 0.03, 0.14, gold);
}
export function cabinet(index: number) {
  const m = villageMesh(true);
  const {
    name,
    paint,
    light: neon,
    width,
  } = slots[index] ?? { name: 'Club', paint: '#2d225e', light: blue, width: 3 };
  // Inlaid sunburst on the rear casing.
  m.box(0, 1.27, -0.424, 1.38, 1.38, 0.053, paint);
  for (const y of [1.21, 2.67]) m.box(0, y, -0.43, 1.49, 0.045, 0.06, neon);
  star(m, 0, 1.93, -0.46, 0.61, gold, 8);
  star(m, 0, 1.93, -0.47, 0.42, light, 4);
  for (let i = 0; i < 5; i++) m.box(0, 0.38 + i * 0.107, -0.42, 1.21, 0.024, 0.06, wood);
  m.box(0, 0.001, 0, 1.67, 2.91, 0.82, black);
  m.box(0, 0.13, 0.43, 1.58, 0.45, 0.09, paint);
  m.box(0, 0.95, 0.4, 1.7, 0.17, 0.63, black);
  m.box(0, 0.98, 0.725, 1.68, 0.047, 0.037, neon);
  for (let i = -3; i <= 3; i++) m.box(0.182 * i, 1.128, 0.613, 0.125, 0.023, 0.094, i === 3 ? pink : light);
  for (const s of [-1, 1]) {
    const pts: V[] = [
      [0.8 * s, 0.03, 0.48],
      [0.8 * s, 0.68, 0.51],
      [0.8 * s, 1.03, 0.781],
      [0.8 * s, 1.44, 0.53],
      [0.8 * s, 2.08, 0.485],
      [0.8 * s, 2.9, 0.56],
      [0.8 * s, 3, 0.46],
    ];
    for (let j = 1; j < pts.length; j++) m.branch(pts[j - 1], pts[j], 0.033, 0.033, neon);
    m.box(s * 0.723, 0.16, 0.49, 0.043, 0.63, 0.06, neon);
  }
  m.box(0, 1.114, 0.415, 1.5, 1.82, 0.063, paint);
  m.box(0, 1.237, 0.46, 1.45, 0.918, 0.046, black);
  for (let i = 0; i < width; i++) {
    const w = 1.4 / width,
      x = (i - (width - 1) * 0.5) * w;
    m.box(x, 1.28, 0.486, w - 0.031, 0.816, 0.03, index === 5 ? jade : white);
    for (let j = 0; j < 3; j++) {
      const y = 1.419 + j * 0.269,
        k = (i + j * 4 + index) % 5;
      if (k === 0) letters(m, '7', y - 0.092, 0.51, 0.19, pink, x);
      else star(m, x, y, 0.51, 0.114, [pink, wine, blue, gold, paint][k], k === 1 ? 4 : 5);
    }
  }
  for (const y of [1.545, 1.823, 2.16, 2.88]) m.box(0, y, 0.517, 1.5, 0.024, 0.02, neon);
  for (let k = -3; k <= 3; k++)
    star(m, 0.183 * k, 2.342 + 0.13 * Math.cos(k), 0.47, 0.19 - 0.033 * Math.abs(k), k % 2 ? gold : light, 4);
  letters(m, name.split(' ')[0].toUpperCase(), 2.664, 0.47, 0.167, light);
  m.box(0, 2.955, 0, 1.57, 0.047, 0.94, neon);
  seat(m, 0, 1.02);
  return m.vertices();
}
export function sign(name: string, w: number, color: string) {
  const m = villageMesh(true),
    text = name.toUpperCase().replace('’', '');
  m.box(0, 0, 0, w, 0.67, 0.11, gold);
  m.box(0, 0.049, -0.064, w - 0.08, 0.565, 0.03, wood);
  for (const x of [-1.21, 1.21]) star(m, x, 0.327, -0.089, 0.21, light, 4);
  star(m, 0, 0.327, -0.089, 0.28, gold, 8);
  m.box(0, 0.046, 0.06, w - 0.084, 0.58, 0.04, black);
  m.box(0, 0.038, 0.084, w - 0.1, 0.036, 0.04, color);
  const h = Math.min(0.39, (w - 0.32) / text.length);
  letters(m, text, (0.67 - h) / 2, 0.097, h, color);
  return m.vertices();
}
export function plaque(number: number) {
  const m = villageMesh(true);
  m.box(0, 0, 0, 0.46, 0.49, 0.066, gold);
  m.box(0, 0.03, 0.04, 0.4, 0.43, 0.038, wine);
  letters(m, String(number), 0.093, 0.066, 0.313, light);
  return m.vertices();
}
export function table(game: Station['game'], felt: string) {
  const m = villageMesh(true);
  const dice = game === 'craps' || game === 'sic';
  disk(m, 0, 0, 0, 0.78, 0.092, wood, 0.78);
  disk(m, 0, 0.091, 0, 0.55, 0.63, black, 0.7);
  disk(m, 0, 0.54, 0, 0.585, 0.086, gold, 0.7);
  if (dice) {
    m.box(0, 0.7, 0, 3.39, 0.39, 1.79, wood);
    m.box(0, 1.09, 0, 3.4, 0.046, 1.8, gold);
    m.box(0, 1.136, 0, 3.21, 0.017, 1.63, felt);
    for (let i = -5; i <= 5; i++) m.box(i * 0.27, 1.154, 0, 0.009, 0.008, 1.37, white);
    for (let i = -2; i <= 2; i++) m.box(0, 1.154, i * 0.33, 2.7, 0.008, 0.01, white);
    for (const s of [-1, 1]) {
      m.box(0, 1.12, s * 0.84, 3.36, 0.12, 0.12, black);
      m.box(s * 1.62, 1.12, 0, 0.13, 0.13, 1.71, black);
      m.box(0.1 * s, 1.163, 0.29 * s, 0.14, 0.14, 0.14, pink);
      m.box(0.1 * s, 1.304, 0.29 * s, 0.04, 0.005, 0.04, white);
    }
  } else {
    disk(m, 0, 0.716, 0, 1.74, 0.1, gold, 0.55);
    disk(m, 0, 0.816, 0, 1.75, 0.145, wood, 0.55);
    disk(m, 0, 0.96, 0, 1.62, 0.013, gold, 0.55);
    disk(m, 0, 0.974, 0, 1.59, 0.012, felt, 0.55);
    if (game === 'roulette') {
      disk(m, -0.83, 0.985, 0, 0.61, 0.129, wood);
      disk(m, -0.83, 1.115, 0, 0.563, 0.032, gold);
      for (let i = 0; i < 36; i++) {
        const p = (j: number): V => [
          -0.83 + 0.53 * Math.sin((j * tau) / 36),
          1.15,
          0.53 * Math.cos((j * tau) / 36),
        ];
        m.tri([-0.83, 1.15, 0], p(i), p(i + 1), i % 2 ? black : pink);
      }
      disk(m, -0.83, 1.15, 0, 0.336, 0.064, wood);
      disk(m, -0.83, 1.215, 0, 0.072, 0.18, gold);
      for (let i = 0; i < 36; i++)
        m.box(
          0.056 + Math.floor(i / 3) * 0.11,
          0.989,
          ((i % 3) - 1) * 0.259,
          0.102,
          0.011,
          0.235,
          i % 2 ? black : wine,
        );
    } else {
      for (let i = -2; i <= 2; i++) {
        m.box(0.39 * i, 0.986, 0.32, 0.214, 0.009, 0.32, white);
        m.box(0.39 * i, 0.996, 0.32, 0.06, 0.006, 0.082, i % 2 ? wine : black);
      }
      for (let j = 0; j < 6; j++)
        for (let i = 0; i <= j; i++)
          m.box(-0.46 + j * 0.182, 0.988 + i * 0.046, -0.464, 0.15, 0.046, 0.144, [pink, blue, white][j % 3]);
    }
  }
  for (const x of [-1.15, 0, 1.15]) seat(m, x, x ? 1 : 1.29);
  m.box(1.22, 0, -0.8, 0.045, 1.6, 0.05, gold);
  return m.vertices();
}
export function prizeWheel() {
  const m = villageMesh(true);
  for (let j = 0; j < 24; j++) {
    const p = (i: number): V => [0.88 * Math.sin((i * tau) / 24), 1.983 + 0.88 * Math.cos((i * tau) / 24), 0];
    m.tri([0, 1.983, 0], p(j), p(j + 1), [pink, blue, gold, jade][j % 4]);
    m.branch(p(j), p(j + 1), 0.041, 0.041, light);
  }
  m.crown(0, 1.983, 0.03, 0.135, gold);
  return m.vertices();
}
export function tray(index: number, single = false) {
  const m = villageMesh(true);
  if (!single) disk(m, 0, 0, 0, 0.306, 0.03, gold);
  for (const s of single ? [0] : [-1, 1]) {
    const x = 0.14 * s;
    disk(m, x, 0.03, 0, 0.076, 0.015, white);
    m.branch([x, 0.033, 0], [x, 0.167, 0], 0.011, 0.011, white);
    m.branch([x, 0.165, 0], [x, 0.284, 0], 0.027, index === 1 ? 0.084 : 0.116, [pink, blue, wine][index]);
    disk(m, x, 0.282, 0, index === 1 ? 0.084 : 0.116, 0.011, light);
    if (index === 0) m.branch([x, 0.237, 0], [x + 0.096, 0.41, 0], 0.009, 0.009, pink);
  }
  return m.vertices();
}
export function bar() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 17, 1, 1, wood);
  m.box(0, 0.97, 0, 17.22, 0.12, 1.24, gold);
  for (const y of [0.1, 0.81]) m.box(0, y, 0.53, 17, 0.04, 0.051, pink);
  m.box(0, 0, -2.8, 18, 6, 0.38, black);
  for (let i = 0; i < 4; i++) {
    const y = 1.45 + i * 0.77;
    m.box(0, y, -2.43, 17, 0.05, 0.76, light);
    for (let k = -19; k <= 19; k++) {
      const x = k * 0.429;
      const tint = [gold, jade, wine, blue, pink][(k + 20 + i) % 5];
      m.box(x, y + 0.05, -2.43, 0.19, 0.37, 0.19, tint);
      m.box(x, y + 0.42, -2.43, 0.076, 0.18, 0.076, tint);
      m.box(x, y + 0.14, -2.33, 0.16, 0.14, 0.021, white);
    }
  }
  letters(m, 'S K Y   B A R', 4.74, -2.54, 0.84, light);
  return m.vertices();
}

export function pillar() {
  const m = villageMesh(true);
  const ivory = '#efce97';
  disk(m, 0, 0, 0, 0.75, 0.47, wood);
  disk(m, 0, 0.46, 0, 0.74, 0.12, gold);
  disk(m, 0, 0.58, 0, 0.62, 0.19, ivory);
  disk(m, 0, 0.77, 0, 0.47, 5.25, ivory);
  for (let n = 0; n < 12; n++) {
    const a = (tau * n) / 12;
    m.box(0.47 * Math.sin(a), 0.9, 0.47 * Math.cos(a), 0.055, 4.6, 0.055, n % 2 ? gold : light);
  }
  for (const y of [0.73, 1.02, 5.37, 5.6, 5.89, 6.23]) {
    const size = y < 5 ? 0.54 : (y - 5) * 0.35 + 0.45;
    disk(m, 0, y, 0, size, 0.13, gold);
    disk(m, 0, y + 0.1, 0, size + 0.01, 0.04, light);
  }
  disk(m, 0, 5.77, 0, 0.65, 0.51, ivory);
  return m.vertices();
}
export function fountain() {
  const m = villageMesh(true);
  disk(m, 0, 0, 0, 2.26, 0.14, gold);
  disk(m, 0, 0.14, 0, 2.21, 0.28, black);
  disk(m, 0, 0.42, 0, 2.22, 0.06, '#7797ff');
  disk(m, 0, 0.48, 0, 2.16, 0.04, '#201450');
  // Flush ceiling rose for the rain curtain, independent of the Sky Bar crystal fixture.
  disk(m, 0, 9.33, 0, 1.96, 0.68, black);
  disk(m, 0, 9.57, 0, 2.08, 0.09, gold);
  for (let k = 0; k < 6; k++)
    disk(m, 0, 0.521 + k * 0.006, 0, 1.86 - k * 0.22, 0.005, k % 2 ? '#4227a1' : '#6445e4');
  for (const [r, y, c] of [
    [1.83, 9.05, gold],
    [1.74, 8.91, black],
    [1.52, 8.84, blue],
    [1.41, 8.77, '#3d2cb4'],
  ] as const) {
    m.branch([0, y, 0], [0, 9.34, 0], r, r, c);
  }
  for (let i = 0; i < 96; i++) {
    const a = (i * tau) / 96;
    const pt = (r: number, h: number): V => [r * Math.sin(a), h, r * Math.cos(a)];
    if (i % 6 === 0) m.crown(...pt(1.55, 8.82), 0.105, blue);
    const r = 1.13 + 0.09 * Math.sin(i * 12);
    const bottom = pt(r + 0.24, 0.59);
    m.branch(pt(r, 8.78), bottom, 0.018, 0.032, i % 3 ? '#7351f8' : '#46caff');
    m.crown(...bottom, 0.062 + 0.036 * Math.sin(9 * i), '#86caff');
  }
  return m.vertices();
}

// Revolve the moulding profile above the Sky Bar approach. The underside is visible from the doors.
export function grandChandelier() {
  const m = villageMesh(true);
  const band = (r: number, y: number, s: number, h: number, c: string, n = 80) => {
    const at = (i: number, d: number, b: number): V => [
      d * Math.cos((tau * i) / n),
      b,
      d * Math.sin((tau * i) / n),
    ];
    for (let i = 0; i < n; i++) m.quad(at(i, r, y), at(i + 1, r, y), at(i + 1, s, h), at(i, s, h), c);
  };
  const bronze = '#8b4929',
    pearl = '#fff4bf';
  band(8.22, 10, 8.22, 9.66, wood);
  band(8.22, 9.66, 8.12, 9.57, gold);
  band(8.12, 9.57, 7.98, 9.57, pearl);
  band(7.98, 9.57, 7.56, 9.13, bronze);
  band(7.56, 9.13, 7.42, 9.11, gold);
  band(7.42, 9.11, 7.42, 8.92, wood);
  band(7.42, 8.92, 7.21, 8.87, light);
  band(7.21, 8.87, 6.58, 8.87, '#c68044');
  band(6.58, 8.87, 6.45, 8.94, pearl);
  band(6.45, 8.94, 6.33, 9.34, bronze);
  band(6.33, 9.34, 0.01, 9.34, '#ae6435');
  for (let ring = 0; ring < 7; ring++) {
    const r = 6.91 - ring * 0.79,
      n = Math.round(11 * r);
    band(r + 0.039, 9.32, r - 0.039, 9.32, gold);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + ring * 1.38,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      const top = ring ? 9.31 : 8.85;
      const low = 5.14 + 3 * (r / 7) ** 2 + 0.21 * Math.sin(a * 6 + ring * 0.78);
      const at = (y: number, t: number, w: number): V => [x + w * Math.cos(t), y, z + w * Math.sin(t)];
      m.quad([x - 0.013, top, z], [x + 0.013, top, z], [x + 0.013, low, z], [x - 0.013, low, z], gold);
      m.quad([x, top, z - 0.013], [x, top, z + 0.013], [x, low, z + 0.013], [x, low, z - 0.013], gold);
      for (let j = 0; j < Math.ceil((top - low) / 0.69); j++) {
        const y = low + j * 0.68;
        for (let k = 0; k < 5; k++) {
          const t = a + (k * tau) / 5 + j * 1.77,
            tip = at(y + 0.14, t, 0.21);
          const l = at(y + 0.04, t - 0.62, 0.12),
            h = at(y + 0.04, t + 0.62, 0.12);
          m.tri([x, y - 0.065, z], l, tip, k % 2 ? pearl : '#ffd496');
          m.tri([x, y - 0.065, z], tip, h, '#fffafa');
          if (j === 0) m.tri([x, y - 0.29, z], l, h, k % 2 ? '#ffeac1' : white);
        }
      }
    }
  }
  return m.vertices();
}

export function prizeCar(seed: number) {
  const m = villageMesh(true),
    carbon = '#111323',
    rim = '#d8c8aa';
  const paint = ['#fb233b', '#00ceed', '#ff810e', '#bb54fe', '#1d77ff'][seed % 5];
  disk(m, 0, 0, 0, 2.73, 0.12, black);
  disk(m, 0, 0.12, 0, 2.71, 0.044, light);
  disk(m, 0, 0.164, 0, 2.66, 0.125, gold);
  disk(m, 0, 0.289, 0, 2.62, 0.028, wood);
  disk(m, 0, 0.317, 0, 2.51, 0.012, black);
  for (let i = 0; i < 12; i++) {
    const at = (k: number, y: number): V => [
      2.67 * Math.sin((tau * k) / 12),
      y,
      2.67 * Math.cos((tau * k) / 12),
    ];
    m.branch(at(i, 0.12), at(i, 1.02), 0.044, 0.024, rim);
    m.crown(...at(i, 1.04), 0.079, light);
    m.branch(at(i, 0.16), at(i, 0.22), 0.157, 0.037, gold);
    const rope = (t: number) => at(i + t, 0.98 - 0.86 * t * (1 - t));
    for (let j = 0; j < 6; j++) m.branch(rope(j / 6), rope((j + 1) / 6), 0.032, 0.032, '#cf1537');
  }
  // Sculpted single-seater. Sections run rear to nose.
  const shell = (rows: number[][], c: string) => {
    const pt = ([x, y, h, w]: number[], i: number): V => [
      x,
      y + h * Math.sin((tau * i) / 10),
      w * Math.cos((tau * i) / 10),
    ];
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < 10; i++)
        m.quad(
          pt(rows[j - 1], i),
          pt(rows[j], i),
          pt(rows[j], i + 1),
          pt(rows[j - 1], i + 1),
          i === 2 ? white : c,
        );
  };
  m.box(-0.23, 0.39, 0, 3.18, 0.094, 1.22, carbon);
  shell(
    [
      [-1.97, 0.68, 0.06, 0.08],
      [-1.17, 0.77, 0.18, 0.34],
      [-0.67, 0.95, 0.46, 0.29],
      [-0.45, 0.82, 0.29, 0.39],
      [0.24, 0.78, 0.27, 0.38],
      [0.78, 0.81, 0.19, 0.32],
      [2.16, 0.55, 0.092, 0.13],
      [2.25, 0.54, 0.01, 0.01],
    ],
    paint,
  );
  shell(
    [
      [-1.49, 0.52, 0.03, 0.34],
      [-0.31, 0.69, 0.236, 0.76],
      [0.42, 0.68, 0.23, 0.72],
      [0.55, 0.62, 0.092, 0.37],
    ],
    paint,
  );
  m.crown(-0.095, 1.026, 0, 0.309, carbon);
  m.box(-1.96, 0.98, 0, 0.47, 0.084, 1.61, paint);
  m.box(-1.97, 1.134, 0, 0.38, 0.048, 1.61, carbon);
  m.box(2.05, 0.39, 0, 0.5, 0.056, 1.82, carbon);
  for (const s of [-1, 1]) {
    m.branch([0.37, 1.13, 0], [-0.38, 1.17, 0.32 * s], 0.038, 0.046, carbon);
    m.branch([-0.38, 1.17, 0.32 * s], [-0.51, 0.95, 0.33 * s], 0.046, 0.05, carbon);
    m.box(-2, 0.77, s * 0.8, 0.43, 0.45, 0.043, paint);
    m.box(2.04, 0.42, s * 0.88, 0.48, 0.21, 0.06, paint);
    for (let j = 0; j < 3; j++)
      m.box(2.21 - j * 0.161, 0.456 + j * 0.069, s * 0.523, 0.139, 0.04, 0.72, j === 1 ? white : paint);
    m.box(-1.94, 0.58, s * 0.37, 0.11, 0.44, 0.067, carbon);
    for (const x of [-1.43, 1.42]) {
      const at = (i: number, r: number, w: number): V => [
        x + r * Math.cos((i * tau) / 24),
        0.705 + r * Math.sin((i * tau) / 24),
        s * w,
      ];
      for (const a of [-0.35, 0.35])
        m.branch([x + a, 0.62, 0.1 * s], [x, 0.705, 0.78 * s], 0.038, 0.03, carbon);
      for (const [r, w, rr, ww, col] of [
        [0.22, 0.52, 0.376, 0.57, carbon],
        [0.376, 0.57, 0.376, 0.896, '#232133'],
        [0.376, 0.896, 0.347, 0.94, carbon],
        [0.347, 0.94, 0.312, 0.94, carbon],
        [0.312, 0.94, 0.291, 0.94, paint],
        [0.291, 0.94, 0.225, 0.94, carbon],
        [0.225, 0.94, 0.206, 0.94, rim],
        [0.206, 0.94, 0, 0.94, black],
      ] as const)
        for (let i = 0; i < 24; i++)
          m.quad(at(i, r, w), at(i + 1, r, w), at(i + 1, rr, ww), at(i, rr, ww), col);
      for (let i = 0; i < 24; i += 3) m.tri(at(i, 0.2, 0.947), at(i + 1, 0.2, 0.947), at(i, 0, 0.947), rim);
      m.crown(x, 0.705, s * 0.955, 0.062, gold);
    }
  }
  m.branch([0.37, 1.13, 0], [0.38, 0.97, 0], 0.034, 0.046, carbon);
  return m.vertices();
}
