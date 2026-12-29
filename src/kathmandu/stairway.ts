import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { flights, rise, stairAt } from './ascent';
import { flags } from './temple';

const stone = '#958e80',
  cap = '#cdc4b1',
  iron = '#b8c1cb',
  gold = '#efb138';
const seed = (n: number) => Math.abs(Math.sin(n * 73.28 + 3) * 7381.1) % 1;
const sides = [-1, 1];
// The retaining walls finish at the low parapet beside the summit landing.
const parapet = (index: number) => (index === flights.length - 1 ? 0.67 : 2.52);

export const guardians = [
  { index: 1, kind: 'snow', scale: 0.91 },
  { index: 2, kind: 'buddha', scale: 0.92 },
  { index: 27, kind: 'lion', scale: 1.04 },
  { index: 28, kind: 'elephant', scale: 1.1 },
  { index: 30, kind: 'garuda', scale: 1.08 },
] as const;

export const pedestals = guardians.flatMap(({ index, kind, scale }) => {
  const f = flights[index];
  const d = (f.end + f.next) / 2;
  // The Buddha's back panel needs a broad, deep plinth.
  const width = kind === 'buddha' ? 5.2 : 2.04,
    depth = kind === 'buddha' ? 3.1 : 2.48;
  return sides.map((side) => ({
    x: f.x + f.shift + side * (f.width + width / 2 + 0.25),
    y: (f.first + f.count) * rise + (kind === 'buddha' ? 0.58 : 0.89),
    z: -d,
    width,
    depth,
    side,
    scale,
    kind,
  }));
});

export const altar = flights[20],
  niche = flights[21];
export const altarTop = (altar.first + altar.count) * rise + 0.1;
export const nicheTop = (niche.first + niche.count) * rise + 0.1;

// A sloped strip with closed sides for coping and retaining walls.
function strip(m: VillageMesh, a: V, b: V, width: number, depth: number, color: string, top = color) {
  const half = width / 2;
  const edge = ([x, y, z]: V, s: number, dy = 0): V => [x + s * half, y - dy, z];
  m.quad(edge(a, -1), edge(a, 1), edge(b, 1), edge(b, -1), top);
  for (const s of sides) {
    m.quad(edge(a, s), edge(b, s), edge(b, s, depth), edge(a, s, depth), color);
  }
  for (const v of [a, b]) m.quad(edge(v, -1, depth), edge(v, 1, depth), edge(v, 1), edge(v, -1), color);
}

function rail(m: VillageMesh, a: V, b: V, base: number) {
  const at = (t: number, h: number): V => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + h,
    a[2] + (b[2] - a[2]) * t,
  ];
  const posts = Math.ceil((a[2] - b[2]) / 1.55);
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    m.branch(at(t, base), at(t, 1.06), 0.033, 0.032, iron);
    m.branch(at(t, base), at(t, base + 0.05), 0.062, 0.052, '#696c76');
  }
  for (const h of [0.61, 1.06]) {
    const radius = h === 1.06 ? 0.041 : 0.023;
    m.branch(at(0, h), at(1, h), radius, radius, iron);
  }
}

export function masonry() {
  const m = villageMesh(true);
  for (const f of flights) {
    const { x, start, end, next, first, width, count, shift, tread } = f;
    const low = first * rise,
      high = (first + count) * rise;
    for (let i = 0; i < count; i++) {
      const d = start + i * tread,
        y = low + (i + 1) * rise;
      const left = x + (shift * i) / count - width;
      const right = left + 2 * width;
      const skew = shift / count;
      m.quad([left, y - rise, -d], [right, y - rise, -d], [right, y, -d], [left, y, -d], stone);
      m.quad(
        [left, y, -d],
        [right, y, -d],
        [right + skew, y, -d - tread],
        [left + skew, y, -d - tread],
        ['#bfb6a5', '#b8b09f', '#bdb7a7', '#c5bdac'][Math.floor(seed(first + i) * 4)],
      );
      m.quad(
        [left, y - 0.019, -d + 0.003],
        [right, y - 0.019, -d + 0.003],
        [right, y, -d + 0.003],
        [left, y, -d + 0.003],
        '#dfd5be',
      );
    }
    const upper = x + shift;
    if (next > end) {
      m.quad(
        [upper - width, high, -end],
        [upper + width, high, -end],
        [upper + f.nextWidth, high, -next],
        [upper - f.nextWidth, high, -next],
        cap,
      );
    }
    for (const s of sides) {
      const a = x + s * (width + 0.14),
        b = a + shift,
        c = upper + s * (f.nextWidth + 0.14);
      strip(m, [a, low + 0.39, -start], [b, high + 0.39, -end], 0.32, 1.62, stone);
      strip(m, [a, low + 0.46, -start], [b, high + 0.46, -end], 0.39, 0.074, '#aea492', cap);
      if (next > end) {
        strip(m, [b, high + 0.39, -end], [c, high + 0.39, -next], 0.32, 1.62, stone);
        strip(m, [b, high + 0.46, -end], [c, high + 0.46, -next], 0.39, 0.074, '#aea492', cap);
      }
      if (f.index >= 31) {
        const wallX = s * 4.32;
        m.box(
          wallX,
          low - 1,
          -(start + next) / 2,
          0.48,
          high - low + 1 + parapet(f.index),
          next - start,
          stone,
        );
        m.box(wallX, high + parapet(f.index), -(start + next) / 2, 0.62, 0.13, next - start, cap);
        m.box(
          s * 9.5,
          low - 4,
          -(start + next) / 2,
          10,
          high - low + 3.56 + parapet(f.index),
          next - start,
          stone,
        );
      }
    }
  }
  for (const p of pedestals) {
    m.box(p.x, p.y - 3.6, p.z, p.width, 3.47, p.depth, stone);
    m.box(p.x, p.y - 0.13, p.z, p.width + 0.14, 0.13, p.depth + 0.12, stone, cap);
  }
  for (const f of [altar, niche]) {
    m.box(
      f.x,
      (f.first + f.count) * rise,
      -(f.start + f.end) / 2,
      3.13,
      0.1,
      f.end - f.start + 0.1,
      stone,
      cap,
    );
  }
  return m.vertices();
}

export function brickwork() {
  const m = villageMesh(true);
  const brick = '#ad533e';
  for (const f of [altar, niche]) {
    m.box(f.x, f.first * rise - 0.1, -(f.start + f.end) / 2, 3, 0.1 + f.count * rise, f.end - f.start, brick);
  }
  for (const f of flights.slice(31)) {
    const y = (f.first + f.count) * rise;
    for (const s of sides) {
      m.box(
        s * 4.32,
        f.first * rise - 1,
        -(f.start + f.next) / 2,
        0.49,
        y - f.first * rise + 1 + parapet(f.index),
        f.next - f.start,
        brick,
      );
      m.box(s * 9.5, y + parapet(f.index) - 0.44, -(f.start + f.next) / 2, 10, 0.41, f.next - f.start, brick);
    }
  }
  return m.vertices();
}

function dharma(m: VillageMesh, x: number, y: number, z: number) {
  const ring = (a: number, r: number): V => [x + r * Math.cos(a), y + r * Math.sin(a), z];
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16,
      b = ((i + 1) * Math.PI) / 16;
    m.tri([x, y, z - 0.025], ring(a, 0.62), ring(b, 0.62), '#a03228');
    m.branch(ring(a, 0.635), ring(b, 0.635), 0.057, 0.057, gold);
    if (i % 4 === 0) m.branch([x, y, z], ring(a, 0.63), 0.023, 0.017, gold);
  }
  m.crown(x, y, z, 0.074, gold);
  for (const s of sides)
    m.branch([x + s * 0.18, y - 1.19, z], [x + s * 0.18, y - 0.61, z], 0.035, 0.035, iron);
}

export function fittings() {
  const m = villageMesh(true);
  for (const f of flights) {
    const low = f.first * rise,
      high = low + f.count * rise;
    for (const s of sides) {
      if (f.divider === 0.44) {
        const x = f.x + s * 0.165;
        rail(m, [x, low, -f.start], [x + f.shift, high, -f.end], 0);
        for (const t of [0, 1]) {
          const c = f.x + t * f.shift,
            z = -(t ? f.end : f.start),
            y = (t ? high : low) + 1.06;
          if (s === 1) m.branch([c - 0.165, y, z], [c + 0.165, y, z], 0.036, 0.036, iron);
        }
      }
      if (f.index >= 26) {
        const x = f.x + s * (f.width + 0.11);
        rail(m, [x, low, -f.start], [x + f.shift, high, -f.end], 0.46);
      }
    }
  }
  const gateway = flights[27];
  for (const s of sides) dharma(m, s * 4.1, gateway.first * rise + 1.65, -gateway.start);
  const x = altar.x,
    z = -altar.start - 0.65;
  for (const s of sides) m.box(x + s * 0.91, altarTop, z, 0.09, 0.39, 0.32, '#543229');
  m.box(x, altarTop + 0.39, z, 2.09, 0.086, 0.45, '#79412b');
  for (let i = -5; i <= 5; i++) {
    const px = x + i * 0.18;
    m.branch([px, altarTop + 0.47, z], [px, altarTop + 0.58, z], 0.036, 0.082, '#b36125');
    m.crown(px, altarTop + 0.58, z, 0.064, '#ffbe54');
    m.branch([px, altarTop + 0.58, z], [px + 0.012, altarTop + 0.686, z], 0.031, 0.002, '#fff4bf');
  }
  for (let i = 0; i < 31; i++)
    m.crown(
      x - 1.23 + 0.16 * Math.cos(i),
      altarTop + 0.062,
      z + 0.32 * Math.sin(i * 2),
      0.075,
      i % 3 ? '#ffab12' : '#e95616',
    );
  return m.vertices();
}

export const canopies = [2, 6, 10, 14, 18, 22, 25, 28, 30].map((i) => flights[i]);
// Half the distance between a canopy's poles. The third landing's stand outside the Buddhas.
export const poleSpan = (f: (typeof flights)[number]) => f.width + (f.index === 2 ? 5.9 : 1.85);
export function bunting() {
  const m = villageMesh(true);
  for (const f of canopies) {
    const d = (f.end + f.next) / 2;
    const y = (f.first + f.count) * rise;
    const x = stairAt(d).x;
    const span = poleSpan(f);
    for (const s of sides) {
      m.branch([x + s * span, y - 2, -d], [x + s * span, y + 6.9, -d], 0.081, 0.056, '#654330');
      m.crown(x + s * span, y + 6.94, -d, 0.114, gold);
    }
    for (let i = 0; i < 3; i++)
      flags(
        m,
        [x - span, y + 5.56 + i * 0.65, -d],
        [x + span, y + 5.67 + i * 0.58, -d],
        Math.round(span * 5.2),
        1.33 + i * 0.06,
      );
  }
  return m.vertices();
}

export const perches = [0, 3, 5, 8, 11, 12, 15, 17, 19, 22, 24, 25, 27, 29].flatMap((index, i) => {
  const f = flights[index],
    side = i % 2 ? 1 : -1;
  return Array.from({ length: i % 3 === 1 ? 2 : 1 }, (_, j) => {
    const d = (f.end + f.next) / 2 + (i % 3 === 1 ? j - 0.5 : 0);
    const p = stairAt(d);
    return { x: p.x + side * (p.width + 0.14), y: p.step * rise + 0.46, z: -d, side, size: j ? 0.69 : 1.06 };
  });
});
