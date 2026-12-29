import { villageMesh, type V } from '../lounge/mesh';
import { outline, plan } from '../games/skate/park';

// Built in the park's plan metres; renderSkate.ts draws these at park.shift.
const { court, height, pools, rails } = plan;
import { letters } from './shops';

const iron = '#243040',
  gold = '#ffbe54',
  cream = '#fff4bf',
  mint = '#2dc2b0',
  coral = '#f35739',
  stone = '#d6cec1';
export function concrete() {
  const m = villageMesh(true);
  // One shared grid across the transitions and flat deck.
  const row = (j: number) =>
    Array.from({ length: 145 }, (_, i): V => {
      const x = 14 + i / 3,
        z = court.front - j / 3;
      return [x, height(x, z), z];
    });
  let prev = row(0);
  for (let j = 1; j <= (court.front - court.back) * 3; j++) {
    const next = row(j);
    for (let i = 0; i < 144; i++) {
      const y = prev[i][1];
      const tint = y < 0 ? '#b1c4ce' : y > 0.1 ? '#b7b8b8' : '#d7d6cb';
      m.quad(prev[i], prev[i + 1], next[i + 1], next[i], tint);
    }
    prev = next;
  }
  return m.vertices();
}

export function skatePark() {
  const m = villageMesh(true);
  // Twin lips over the reclaimed street, with two-tone coping and a flat bottom.
  for (const side of [-1, 1]) {
    const z = 18 + side * 6.5;
    m.branch([21.2, 2.56, z], [30.8, 2.56, z], 0.074, 0.074, iron);
    for (let i = 0; i < 12; i++) {
      const x = 21.2 + i * 0.8;
      m.quad(
        [x, 2.58, z],
        [x + 0.8, 2.58, z],
        [x + 0.8, 2.58, z + side * 0.52],
        [x, 2.58, z + side * 0.52],
        i % 2 ? mint : cream,
      );
    }
  }
  // Silver coping and coloured tile stripes follow the lobes.
  for (const b of pools) {
    const arc = (i: number, r: number, y: number): V => {
      const a = (i * Math.PI) / 48;
      const scale = r * outline(b.lobes, a);
      return [b.x + b.rx * scale * Math.cos(a), y, b.z + b.rz * scale * Math.sin(a)];
    };
    for (let i = 0; i < 96; i++) {
      m.quad(
        arc(i, 1, 0.024),
        arc(i + 1, 1, 0.024),
        arc(i + 1, 1.061, 0.024),
        arc(i, 1.061, 0.024),
        i % 8 === 0 ? cream : b.accent,
      );
      m.branch(arc(i, 1, 0.027), arc(i + 1, 1, 0.027), 0.048, 0.048, '#747f86');
    }
  }
  for (const { x, a, b, h } of rails) {
    const radius=h>=.8?.083:.055;
    const top = (z: number): V => [x, height(x, z) + h, z];
    for (let z = a; z < b; z += 0.5) m.branch(top(z), top(z + 0.5), radius, radius, coral);
    for (let z = a + 0.25; z < b; z += 1.75) m.branch([x, height(x, z), z], top(z), 0.042, 0.042, iron);
  }
  // Contrast strips along banks and stepped sides.
  for (const [x, a, b] of [
    [27.7, -8, 2],
    [32.3, -8, 2],
    [34.2, -11, 0],
    [37.8, -11, 0],
    [47, -10, 2],
    [20, -15, -11],
    [24, -15, -11],
  ]) {
    for (let z = a; z < b; z += 0.25) {
      const mark = (u: number, v: number): V => [u, height(u, v) + 0.036, v];
      m.quad(
        mark(x, z),
        mark(x, z + 0.25),
        mark(x + 0.13, z + 0.25),
        mark(x + 0.13, z),
        x === 47 ? coral : iron,
      );
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = -12 + i * 0.4;
    m.box(36, 0, z, 2.6, 0.18 * (i + 1), 0.4, iron, stone);
  }
  // Painted takeoff arrows and rail sockets.
  for (const { x, a, b } of rails) {
    for (const z of [a, b]) m.box(x, height(x, z), z, 0.36, 0.03, 0.2, iron);
    for (const z of [b + 1, b + 1.6]) {
      for (const s of [-1, 1]) {
        const pt = (u: number, v: number): V => [x + u, height(x + u, z + v) + 0.023, z + v];
        m.quad(pt(0, 0), pt(s * 0.54, 0.33), pt(s * 0.54, 0.52), pt(0, 0.19), coral);
      }
    }
  }
  // Masonry pillars and open pickets.
  function fence(x: number, z: number, u: number, v: number) {
    const n = Math.ceil(Math.hypot(x - u, z - v) / 3);
    const point = (t: number, y: number): V => [x + (u - x) * t, y, z + (v - z) * t];
    for (let i = 0; i <= n; i++) {
      const [a, , b] = point(i / n, 0);
      m.box(a, -0.18, b, 0.36, 1.66, 0.36, '#978b7a');
      m.box(a, 1.48, b, 0.44, 0.13, 0.44, stone);
    }
    for (let i = 0; i < n * 8; i++)
      m.branch(point(i / (n * 8), 0.13), point(i / (n * 8), 1.37), 0.017, 0.017, iron);
    for (const y of [0.2, 1.13, 1.36]) m.branch(point(0, y), point(1, y), 0.042, 0.042, iron);
  }
  fence(14, 6, 14, court.front);
  fence(14, court.front, 62, court.front);
  fence(62, court.front, 62, court.back);
  fence(14, 0, 14, court.back);
  // Retaining walls behind the hillside cut.
  m.box(13.94, -4, -21, 0.12, 4, 42, stone);
  m.box(38, -4, -42.34, 48, 7.96, 0.56, iron);
  // Painted Himalayan skyline, sun and layered ridges behind the bowls.
  m.box(38, 3.92, -42.34, 48, 0.14, 0.65, gold);
  for (let i = 0; i < 36; i++) {
    const edge = (j: number): V => [
      22 + 1.55 * Math.cos((j * Math.PI) / 18),
      2 + 1.55 * Math.sin((j * Math.PI) / 18),
      -42.03,
    ];
    m.tri([22, 2, -42.03], edge(i), edge(i + 1), coral);
  }
  for (let i = 0; i < 8; i++) {
    const x = 14 + 6 * i,
      y = 2.3 + 1.27 * Math.sin(1.68 * i + 0.9),
      z = -42.01;
    m.tri([x, 0, z], [x + 6, 0, z], [x + 3, y, z], i % 2 ? '#448a9a' : '#286679');
    m.tri([x + 2.16, y * 0.72, z + 0.01], [x + 3.84, y * 0.72, z + 0.01], [x + 3, y, z + 0.01], cream);
    m.tri([x - 2, 0, z + 0.02], [x + 4, 0, z + 0.02], [x + 1, 1.55, z + 0.02], mint);
  }
  m.box(37, 1.42, -41.96, 14, 1.93, 0.11, iron);
  letters(m, 'WALL BOUNCE', 1.9, -41.88, 0.91, cream, 37);
  for (const x of [14, 62])
    for (let z = court.back + 3; z < court.front; z += 6) {
      if (x === 14 && z === 3) continue;
      m.box(x, 0, z, 0.18, 0.24, 6, (z - 3) % 12 === 0 ? mint : coral);
    }
  // Arch faces west. Local lettering runs along the Z axis.
  for (const z of [0, 6]) {
    for (let i = 0; i < 8; i++) m.box(14, i * 0.34, z, 0.72, 0.33, 0.72, i % 2 ? '#d6cdb9' : '#aba497');
    m.box(14, 2.72, z, 0.86, 0.18, 0.86, iron);
    m.box(14, 2.9, z, 0.21, 3.18, 0.21, iron);
    m.crown(14, 6.1, z, 0.2, gold);
    m.box(13.61, 1.61, z, 0.1, 0.6, 0.29, cream);
  }
  m.box(14, 3.66, 3, 0.25, 1.98, 8.26, iron);
  for (const y of [3.73, 5.51]) m.box(13.85, y, 3, 0.05, 0.08, 8.17, gold);
  const at = ([u, y, v]: V): V => [14 - v, y, 3 + u];
  const sign = { ...m, quad: (a: V, b: V, c: V, d: V, t: string) => m.quad(at(a), at(b), at(c), at(d), t) };
  letters(sign, 'NEW', 4.64, 0.18, 0.75, cream);
  letters(sign, 'SKATE PARK', 3.94, 0.18, 0.5, gold);
  for (const z of [-0.15, 6.15]) {
    for (const s of [-1, 1]) m.crown(13.79, 4.69, z + s * 0.48, 0.23, coral);
    m.crown(13.77, 4.69, z, 0.55, coral);
    m.crown(13.5, 4.59, z, 0.393, cream);
    for (const s of [-1, 1]) m.crown(13.22, 4.72, z + s * 0.17, 0.074, iron);
    m.crown(13.16, 4.48, z, 0.091, iron);
  }
  // Lamps and planted palms outside the riding line.
  for (const x of [15, 29, 43, 61]) {
    for (const z of [court.back + 0.1, court.front - 0.1]) {
      m.branch([x, 0, z], [x, 6, z], 0.112, 0.07, iron);
      m.box(x, 5.75, z, 1.62, 0.52, 0.25, iron);
      for (let i = -2; i <= 2; i++) m.box(x + i * 0.3, 5.81, z, 0.24, 0.32, 0.29, cream);
    }
  }
  for (const [x, z] of [
    [26, -45],
    [44, -45],
    [64, -15],
    [64, 4],
    [64, 22],
    [49, 32],
    [24, 32],
  ]) {
    m.branch([x, -2, z], [x, 6, z], 0.34, 0.18, '#876147');
    for (let i = 0; i < 13; i++) {
      const a = 2.4 * i;
      const pt = (r: number, h: number, w: number): V => [
        x + r * Math.cos(a) + w * Math.sin(a),
        h,
        z + r * Math.sin(a) - w * Math.cos(a),
      ];
      const c = ['#5e923d', '#386b37', '#98b443'][i % 3];
      const y = 6.6 + (i % 3) * 0.36;
      for (const s of [-1, 1]) {
        m.tri(pt(0, 6, 0), pt(1.3, y, 0.48 * s), pt(1.5, y + 0.23, 0), c);
        m.tri(pt(1.5, y + 0.23, 0), pt(1.3, y, 0.48 * s), pt(3.2, y - 1.6, 0), c);
      }
    }
  }
  return m.vertices();
}

export function skateboard() {
  const m = villageMesh(true);
  for (const s of [-1, 1]) {
    const z = s * 0.36;
    m.branch([-0.203, -0.067, z], [0.203, -0.067, z], 0.022, 0.022, '#aab4be');
    for (const j of [-1, 1]) {
      m.branch([j * 0.139, -0.077, z], [j * 0.202, -0.077, z], 0.06, 0.06, cream);
      m.crown(j * 0.201, -0.077, z, 0.044, coral);
    }
  }
  for (let i = -6; i < 6; i++) {
    const edge = (n: number, s: number, offset = 0): V => [
      s * (Math.abs(n) === 6 ? 0.105 : 0.17),
      Math.max(0, Math.abs(n) - 4) * 0.043 + offset,
      n * 0.098,
    ];
    m.quad(edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), edge(i, 1), i === 3 ? mint : iron);
    m.quad(
      edge(i, -1, -0.043),
      edge(i + 1, -1, -0.043),
      edge(i + 1, 1, -0.043),
      edge(i, 1, -0.043),
      i % 3 ? mint : coral,
    );
    for (const s of [-1, 1])
      m.quad(edge(i, s), edge(i + 1, s), edge(i + 1, s, -0.043), edge(i, s, -0.043), gold);
  }
  return m.vertices();
}
