import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { palaceZ } from './avenue';
import { buildings, center, rise, run, steps, tau, top, towers, tread } from './hill';
import { flags, polar } from './temple';
import { vajra } from './statues';

const wood = '#542a25',
  tile = '#74392d',
  stone = '#86766a',
  cream = '#fff3d7',
  gold = '#efb544';
const walls = ['#b3563e', '#f2d4a1', '#d08054', '#edf0db', '#bc604b', '#ffd89a'];
const seed = (i: number) => Math.abs(Math.sin(i * 41.35 + 4.1) * 1375.07) % 1;

export function roof(
  m: VillageMesh,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color: string,
) {
  m.box(x, y, z, w, 0.14, d, wood);
  const a = w / 2,
    b = d / 2;
  for (const s of [-1, 1]) {
    m.quad(
      [x - a, y + 0.14, z + s * b],
      [x + a, y + 0.14, z + s * b],
      [x + a * 0.48, y + h, z + s * b * 0.48],
      [x - a * 0.48, y + h, z + s * b * 0.48],
      color,
    );
    m.quad(
      [x + s * a, y + 0.14, z - b],
      [x + s * a, y + 0.14, z + b],
      [x + s * a * 0.48, y + h, z + b * 0.48],
      [x + s * a * 0.48, y + h, z - b * 0.48],
      color,
    );
    for (const t of [-1, 1])
      m.branch([x + s * a, y + 0.2, z + t * b], [x + s * a * 0.48, y + h, z + t * b * 0.48], 0.091, 0.072, wood);
  }
  m.box(x, y + h - 0.02, z, w * 0.5, 0.1, d * 0.5, color);
}

export function house(m: VillageMesh, x: number, z: number, w: number, d: number, id: number) {
  const levels = 2 + (id % 2),
    h = levels * 2.65;
  m.box(x, 0, z, w, h, d, walls[id % walls.length]);
  for (let i = 0; i < levels; i++) {
    m.box(x, i * 2.65, z, w + 0.13, 0.23, d + 0.13, wood);
    for (const s of [-1, 1]) {
      for (let j = -1; j <= 1; j++) {
        const door = i === 0 && j === 0;
        const px = x + j * w * 0.31,
          py = i * 2.65 + (door ? 0.03 : 0.82),
          pz = z + (s * d) / 2;
        m.box(px, py, pz, 1.53, door ? 2.23 : 1.37, 0.25, wood);
        m.box(px, py + 0.1, pz + s * 0.127, 1.29, door ? 2.04 : 1.16, 0.05, '#222432');
        for (const k of [-1, 1])
          m.box(px + k * 0.246, py + 0.1, pz + s * 0.172, 0.068, door ? 2.05 : 1.16, 0.06, tile);
        m.box(px, py + (door ? 2.23 : 1.37), pz, 1.86, 0.117, 0.69, wood);
      }
      for (const j of [-1, 1]) m.box(x + (s * w) / 2, i * 2.65 + 0.79, z + j * d * 0.242, 0.23, 1.39, 1.6, wood);
    }
  }
  roof(m, x, h, z, w + 1.35, d + 1.35, 1.48, id % 2 ? '#494350' : '#b85538');
}

function shikhara(m: VillageMesh, x: number, z: number) {
  m.box(x, 0, z, 4.6, 0.62, 4.6, stone);
  m.box(x, 0.62, z, 4.26, 3.82, 4.26, cream);
  for (const s of [-1, 1]) {
    m.box(x, 0.62, z + s * 2.14, 1.56, 2.72, 0.16, wood);
    m.box(x, 3.34, z + s * 2.14, 2.19, 0.22, 0.71, gold);
  }
  for (let j = 0; j < 4; j++)
    m.box(x, 4.44 + 0.2 * j, z, 4.7 - j * 0.24, 0.2, 4.7 - j * 0.24, j % 2 ? cream : tile);
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20;
    const lower = polar(a, 5.24, 1.65),
      upper = polar(a, 11.9, 0.83);
    m.branch([x + lower[0], 5.24, z + lower[2]], [x + upper[0], 11.9, z + upper[2]], 0.37, 0.199, cream);
  }
  m.branch([x, 5, z], [x, 12, z], 1.69, 0.86, cream);
  m.branch([x, 11.88, z], [x, 12.46, z], 1.12, 0.31, gold);
  m.branch([x, 12.46, z], [x, 13.75, z], 0.29, 0.01, gold);
}

export function courtyard() {
  const m = villageMesh(true);
  m.box(0, -6, 0, 53, 6, 54, '#796658', '#d7c1a5');
  for (let j = 0; j < 36; j++) {
    const edge = (i: number, h: number): V => {
      const a = (i * tau) / 36;
      const r = 26.4 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
      return polar(a, -0.25 - h * top, r + h * (32 + seed(i % 36) * 9));
    };
    m.quad(edge(j, 0), edge(j + 1, 0), edge(j + 1, 1.04), edge(j, 1.04), j % 2 ? '#57713c' : '#5a7b41');
  }
  for (const s of [-1, 1]) {
    m.box(s * 26.29, 0, 0, 0.41, 0.84, 54, stone, cream);
    m.box(s * 15.25, 0, 26.7, 22.5, 0.75, 0.5, stone, cream);
  }
  m.box(0, 0, -26.7, 53, 0.8, 0.54, stone, cream);
  vajra(m, 20);
  towers.forEach((x) => shikhara(m, x, 20));
  buildings.forEach((b, i) => {
    if (i !== 2) house(m, b.x, b.z - center, b.width, b.depth, i);
  });
  for (let i = 0; i < 3; i++) {
    const w = 7.5 - i * 1.7;
    m.box(0, i * 3, -22, w, 3, w * 0.72, i ? '#c74427' : wood);
    for (let j = -2; j <= 2; j++) m.box(j * w * 0.207, i * 3, -22 + w * 0.36, 0.22, 3, 0.28, gold);
    roof(m, 0, 2.82 + i * 3, -22, w + 2.6, w * 0.72 + 2.6, 1.24, '#a64e2d');
  }
  m.branch([0, 10, -22], [0, 12.42, -22], 0.39, 0.02, gold);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * tau) / 12;
    const end = polar(a, 6, 24);
    flags(m, polar(a, 22.1, 1.1), end, 44, 2.84);
    m.branch([end[0], 0, end[2]], end, 0.073, 0.055, wood);
  }
  return m.vertices();
}

export function approach() {
  const m = villageMesh(true);
  m.box(0, -0.6, 7, 34, 0.6, 14, stone, '#d9c3a6');
  m.box(0, -0.54, 11, 87, 0.56, 6, '#5d5860');
  for (let i = -10; i <= 10; i++) m.box(i * 4, 0.023, 11, 2, 0.008, 0.1, cream);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) house(m, s * (18 + 9 * i), 3, 8.9, 8, i + (s > 0 ? 2 : 0));
    house(m, s * 29, 20, 9, 8, 3);
    for (let i = 0; i < 4; i++) {
      const x = s * (8.9 + 1.49 * i);
      m.box(x, 0, 2, 1.41, 1.04, 1.25, wood, '#cc8742');
      m.box(x, 2.39, 2, 1.49, 0.15, 2.22, i % 2 ? '#ecac34' : '#b43327');
      m.box(x - 0.65, 0, 1.53, 0.08, 2.41, 0.08, wood);
      for (let j = 0; j < 6; j++) m.crown(x - 0.47 + 0.18 * j, 1.12, 2.18, 0.134, j % 2 ? '#ff9e27' : '#ed5423');
    }
  }
  flags(m, [-14, 6, 2], [14, 6, 2], 44, 1.56);
  for (let i = 0; i < steps; i++) {
    const y = i * rise,
      z = -(i + 0.5) * tread;
    m.box(
      0,
      y - 0.12,
      z,
      8,
      rise + 0.12,
      tread,
      ['#938477', '#85786d', '#988b7f'][i % 3],
      ['#baa68d', '#cbb79f', '#c0ad98'][i % 3],
    );
    m.box(0, y + rise - 0.027, z + tread / 2, 8, 0.027, 0.026, '#c4b098');
    if (i % 6 === 0) for (const x of [-3.93, 0, 3.93]) m.box(x, y, z, 0.079, 1.21, 0.079, '#6c5c55');
    if (i % 12 === 0) {
      const end = Math.min(steps, i + 12);
      for (const x of [-3.93, 0, 3.93]) {
        m.branch([x, y + 1.14, -i * tread], [x, end * rise + 1.14, -end * tread], 0.056, 0.056, '#cdc5ae');
      }
      if (i % 48 === 12) flags(m, [-6, y + 5.6, z], [6, y + 5.3, z], 22, 1.06);
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [4, 13, 22, 31]) {
      const h = (v: number) => -0.19 - (v - 4) ** 1.31 * 0.31;
      m.quad(
        [s * x, h(x), 0],
        [s * (x + 9), h(x + 9), 0],
        [s * (x + 9), top + h(x + 9), -run],
        [s * x, top + h(x), -run],
        '#6a883e',
      );
    }
    m.quad([s * 4, -1, 0], [s * 4, top - 1, -run], [s * 4, top + 0.49, -run], [s * 4, 0.49, 0], stone);
    m.branch([s * 4.1, 0.41, 0], [s * 4.1, top + 0.41, -run], 0.215, 0.215, '#d9c8ad');
    for (let i = 0; i < 5; i++) {
      const n = i * 72 + 28;
      m.box(s * 5.23, n * rise - 3, -n * tread, 2.45, 3.31, 3.2, stone);
    }
  }
  return m.vertices();
}

export function landscape() {
  const m = villageMesh(true);
  m.box(0, -5, 90, 520, 4, 840, '#a7a16d');
  for (let i = 0; i < 80; i++) {
    const a = (i * tau) / 80,
      p = polar(a, 0, 229 + seed(i) * 16);
    const x = p[0],
      z = p[2] - 95,
      h = 28 + seed(i * 3) * 27;
    if (z > 0 && Math.abs(x) < 110) continue;
    m.branch([x, -4, z], [x, h, z], 62, 2, '#597e84');
    if (h > 52) m.branch([x, h - 18, z], [x, h + 1, z], 10, 0.14, '#fffcf3');
  }
  for (let j = -8; j <= 8; j++) {
    const h = 39 + seed(j + 45) * 47,
      x = j * 27;
    m.branch([x, -7, palaceZ + 101], [x, h, palaceZ + 101], 66, 1, '#56768a');
    if (h > 65) m.branch([x, h - 23, palaceZ + 101], [x, h + 1, palaceZ + 101], 19, 0.3, '#ecf8ff');
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const z = 124 + 23 * i,
        x = s * (155 + 22 * seed(i));
      m.branch([x, -5, z], [x, 38 + 42 * seed(i + 8), z], 65, 0.4, '#55767c');
    }
    for (let j = 0; j < 190; j++) {
      const x = s * (56 + seed(j) * 65),
        z = 180 + seed(j + 481) * (palaceZ - 140),
        h = 6 + seed(j + 437) * 13;
      m.box(x, -1, z, 8, h, 7, walls[j % 6]);
      for (let y = 2; y < h - 2; y += 3) m.box(x, y, z, 8.09, 0.91, 7.08, '#6c6260');
    }
  }
  for (let i = 0; i < 2080; i++) {
    const x = seed(i + 12) * 368 - 184,
      z = seed(i + 2004) * 380 - 265;
    if (Math.abs(x) < 46 && z > center - 43) continue;
    const h = 5 + seed(i + 802) * 15;
    m.box(x, -1, z, 6, h, 6, walls[i % walls.length], i % 3 ? '#c26b51' : '#f0dcb8');
    for (let j = 1; j < h / 3 - 1; j++) {
      m.box(x, j * 3, z, 6.08, 0.82, 6.08, '#67565a');
    }
    if (i % 2) m.box(x, h - 1, z, 2, 1.7, 3, '#a56c53');
  }
  return m.vertices();
}

export function tree() {
  const m = villageMesh(true);
  m.branch([0, -3, 0], [0, 4.8, 0], 0.44, 0.18, wood);
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4,
      x = 2.04 * Math.cos(a),
      z = 2.04 * Math.sin(a),
      y = 4.15 + j * 0.49;
    m.branch([0, 2.16 + j * 0.42, 0], [x, y, z], 0.17, 0.07, wood);
    m.crown(x, y, z, 2.46, ['#497744', '#658d37', '#356542', '#739841'][j % 4]);
  }
  return m.vertices();
}
