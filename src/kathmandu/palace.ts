import { villageMesh, type VillageMesh, type V } from '../lounge/mesh';
import { fountainZ, fountains, gateZ, palaceZ, stairStart } from './avenue';
import { roof } from './district';

const blush = '#ffc3a3',
  coral = '#e48b70',
  buff = '#ffe0b9',
  tile = '#466364',
  glass = '#233544',
  brass = '#d8a252',
  glow = '#ffbe54',
  stone = '#e4cbb1';

export function palace() {
  const m = villageMesh(true),
    z = palaceZ;
  m.box(0, 0, z + 9, 64, 6.6, 17, coral);
  m.box(0, 6.6, z + 9, 47, 3.8, 15, blush);
  roof(m, 0, 10.4, z + 9, 50, 17, 1.8, tile);
  // The central audience hall and its tall, tapered lattice window.
  m.box(0, 0, z + 5, 12, 19, 10, blush);
  const edge = (y: number) => 2.63 - 1.53 * Math.pow((y - 6) / 11, 4);
  for (let i = 0; i < 11; i++) {
    const y = 6 + i,
      a = edge(y),
      b = edge(y + 1);
    m.quad([-a, y, z - 0.04], [a, y, z - 0.04], [b, y + 1, z - 0.04], [-b, y + 1, z - 0.04], glass);
    for (const side of [-1, 1]) m.branch([side * a, y, z - 0.09], [side * b, y + 1, z - 0.09], 0.08, 0.08, buff);
    m.box(0, y, z - 0.1, 2 * a, 0.048, 0.08, brass);
  }
  for (let i = -4; i <= 4; i++)
    m.box(
      i * 0.55,
      6,
      z - 0.14,
      0.08,
      11 * (1 - Math.max(0, (Math.abs(i) * 0.55 - 1.1) / 1.53)) ** 0.25,
      0.1,
      buff,
    );
  for (let i = 0; i < 6; i++)
    m.box(0, 17.1 + i * 0.32, z + 5, 12 + 0.6 * i, 0.33, 10 + 0.52 * i, i === 5 ? '#56332b' : blush);
  m.box(0, 19, z + 5, 14.8, 1.35, 12.5, '#492e2b');
  for (let i = -11; i <= 11; i++) m.box(i * 0.63, 19, z - 1.27, 0.11, 1.35, 0.16, '#945e41');
  roof(m, 0, 20.32, z + 5, 17.4, 15, 2.4, tile);
  m.box(0, 22.7, z + 5, 8.1, 0.67, 6.9, '#422d27');
  roof(m, 0, 23.33, z + 5, 9.3, 8, 1.95, '#598080');
  m.branch([0, 25.3, z + 5], [0, 27.2, z + 5], 0.45, 0.02, brass);
  m.crown(0, 26.3, z + 5, 0.38, glow);
  // The slender tower is to the right as seen from the avenue.
  for (let i = 0; i < 3; i++) m.box(-14, 10 + i * 6, z + 7, 3.7 - i * 0.62, 6, 3.7 - i * 0.62, blush);
  for (let i = -1; i <= 1; i++) m.box(-14 + i * 0.65, 12, z + 5.77, 0.2, 15, 0.23, i ? '#ffe2ba' : '#bd7553');
  for (const s of [-1, 1]) m.box(-14 + s * 0.49, 26.15, z + 5.72, 0.24, 1.19, 0.13, glass);
  m.branch([-14, 28, z + 7], [-14, 29.8, z + 7], 1.5, 0.12, tile);
  m.branch([-14, 29.7, z + 7], [-14, 30.8, z + 7], 0.119, 0.03, glow);
  for (const s of [-1, 1]) {
    m.box(s * 19, 0, z + 3, 25.99, 6.5, 8, coral);
    m.box(s * 19, 6.49, z + 3, 26.5, 0.32, 9, buff);
    m.box(s * 15, 7.42, z + 1.45, 16, 2.13, 0.22, glass);
    for (let i = 0; i < 10; i++) m.box(s * (7 + 1.77 * i), 7.3, z + 1.25, 0.18, 2.3, 0.32, buff);
    m.box(s * 22, 3, z - 1.1, 17, 2, 0.31, glass);
    m.box(s * 22, 2.78, z - 1.5, 17.7, 0.22, 1.2, blush);
    m.box(s * 22, 5, z - 1.5, 17.7, 0.24, 1.2, blush);
    for (let i = 0; i < 12; i++) m.box(s * (13.7 + 1.51 * i), 2.99, z - 1.36, 0.18, 2, 0.34, buff);
    for (let i = 0; i < 7; i++) {
      const x = s * (14 + 2.6 * i);
      if (s < 0) m.branch([x, 1.52, z - 1.01], [x, 1.52, z - 1.12], 0.48, 0.48, glass);
      if (s < 0) m.box(x, 1, z - 1.03, 1, 1, 0.04, coral);
      else m.box(x, 0, z - 2, 0.42, 5.17, 0.45, buff);
    }
    for (let i = 0; i < 3; i++) m.box(s * (4.97 + i * 0.22), 0, z - 1.1, 0.2, 5.6, 2.8, '#aa6f58');
    m.box(s * 4.28, 2.24, z - 1.77, 0.39, 3.25, 0.4, '#724237');
    for (let i = 0; i < 14; i++)
      m.box(s * 4.87, 0, stairStart + 0.2 + i * 0.4, 0.36, 0.52 + (i + 1) * 0.16, 0.4, stone, buff);
    m.branch([s * 4.87, 1.04, stairStart], [s * 4.87, 3.27, z - 2.4], 0.075, 0.075, brass);
  }
  for (let i = 0; i < 14; i++) m.box(0, 0, stairStart + 0.2 + i * 0.4, 9.6, 0.16 * (i + 1), 0.4, '#ac9083', stone);
  m.box(0, 0, z - 1.2, 10, 2.24, 2.4, stone);
  m.box(0, 2.24, z, 7.6, 3.19, 0.16, '#392725');
  for (let i = -3; i <= 3; i++) {
    m.box(i, 2.42, z - 0.1, 0.87, 2.8, 0.09, '#65392c');
    m.crown(i, 3.8, z - 0.18, 0.105, glow);
  }
  roof(m, 0, 5.36, z - 1, 10, 3.8, 0.76, tile);
  return m.vertices();
}

// A reusable knot garden, with a clipped border, radial flower drifts and topiary.
export function parterre() {
  const m = villageMesh(true);
  m.box(0, 0, 0, 9.8, 0.16, 11.8, '#907962', '#56772e');
  for (const s of [-1, 1]) {
    m.box(4.6 * s, 0.16, 0, 0.6, 0.62, 11.8, '#1e613f', '#438642');
    m.box(0, 0.16, 5.6 * s, 8.6, 0.62, 0.6, '#1e613f', '#559848');
    for (const t of [-1, 1]) {
      const x = s * 3.78,
        z = t * 4.8;
      m.branch([x, 0.16, z], [x, 1.74, z], 0.1, 0.08, '#74452b');
      m.crown(x, 1.58, z, 0.95, '#216747');
      m.crown(x, 2.4, z, 0.68, '#438741');
      m.crown(x, 3.01, z, 0.41, '#659c3e');
    }
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12 + j * 0.125,
        r = 1.19 + j * 0.93 + 0.31 * Math.cos(a * 4);
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r * 1.25;
      m.branch([x, 0.16, z], [x, 0.57, z], 0.52, 0.36, j % 2 ? '#458532' : '#639b38');
      m.crown(x, 0.62 + 0.06 * Math.sin(i), z, 0.34, ['#f55a78', '#ffbc29', '#fff1dc'][j]);
    }
  m.branch([0, 0.16, 0], [0, 1.34, 0], 0.43, 0.78, stone);
  m.crown(0, 1.36, 0, 0.88, '#377335');
  for (let i = 0; i < 8; i++) m.crown(0.6 * Math.cos(i * 0.785), 1.79, 0.6 * Math.sin(i * 0.785), 0.23, '#ff5a3b');
  return m.vertices();
}
function basin(m: VillageMesh, x: number) {
  for (let i = 0; i < 36; i++) {
    const p = (r: number, y: number, k = i): V => [
      x + r * Math.cos((k * Math.PI) / 18),
      y,
      fountainZ + r * Math.sin((k * Math.PI) / 18),
    ];
    m.quad(p(3.6, 0), p(3.6, 0.59), p(3.6, 0.59, i + 1), p(3.6, 0, i + 1), stone);
    m.quad(p(3.6, 0.59), p(3.28, 0.59), p(3.28, 0.59, i + 1), p(3.6, 0.59, i + 1), buff);
    m.tri(p(0, 0.54), p(3.31, 0.54), p(3.31, 0.54, i + 1), i % 2 ? '#47c3d7' : '#53ccdc');
    if (i % 4 === 0)
      for (let k = 0; k < 8; k++) {
        const jet = (n: number) => p(0.59 + n * 0.267, 2.38 + 0.31 * n - 0.067 * n * n);
        m.branch(jet(k), jet(k + 1), 0.046, 0.045, '#aceaff');
      }
  }
  m.branch([x, 0.5, fountainZ], [x, 1.94, fountainZ], 0.52, 0.21, stone);
  m.branch([x, 1.94, fountainZ], [x, 2.4, fountainZ], 0.24, 1.01, buff);
  m.branch([x, 2.38, fountainZ], [x, 3.57, fountainZ], 0.15, 0.06, '#aceaff');
  m.crown(x, 3.54, fountainZ, 0.22, '#ddfdff');
}
export function garden() {
  const m = villageMesh(true);
  m.box(0, -1, gateZ + 42, 84, 0.974, 84, '#99b956');
  for (let i = -9; i <= 9; i++) m.box(i * 4, -0.03, gateZ + 22, 4, 0.035, 44, i % 2 ? '#86b549' : '#90bf50');
  for (const x of [-17, 0, 17]) m.box(x, 0.006, gateZ + 22, x ? 3.6 : 6.8, 0.007, 44, '#e4c799');
  for (const z of [gateZ + 3, fountainZ, gateZ + 42]) m.box(0, 0.014, z, 72, 0.007, 3.2, '#e7cea2');
  for (const x of fountains) basin(m, x);
  for (const s of [-1, 1]) {
    m.box(s * 22, 0, gateZ, 33, 0.51, 0.61, stone);
    for (let i = 0; i < 74; i++) m.box(s * (5.7 + i * 0.44), 0.51, gateZ, 0.058, 1.85, 0.065, '#253737');
    for (const y of [0.64, 2.09]) m.box(s * 22, y, gateZ, 33, 0.086, 0.09, brass);
    for (const x of [5.7, 14, 22, 30, 38]) {
      m.box(s * x, 0, gateZ, 1.2, 2.78, 1.2, blush);
      m.box(s * x, 2.78, gateZ, 1.44, 0.2, 1.44, buff);
      m.crown(s * x, 3.34, gateZ, 0.48, glow);
    }
    m.box(s * 36.9, 0, gateZ + 22, 1.21, 1.5, 45, '#296237', '#4e893d');
    for (let i = 0; i < 8; i++) {
      const x = s * 3.64,
        z = gateZ + 5 + 5 * i;
      m.box(x, 0, z, 0.38, 0.66, 0.38, '#344544');
      m.box(x, 0.66, z, 0.34, 0.23, 0.34, glow);
      m.box(x, 0.89, z, 0.45, 0.09, 0.45, brass);
    }
  }
  return m.vertices();
}
