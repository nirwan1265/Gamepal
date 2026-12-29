import { villageMesh, type VillageMesh, type V } from '../lounge/mesh';
import { runs, inset, bridge } from './dallu';
import { bouquet, kettle, type ShopKind } from './pasal';
import { letters } from './shops';

const black = '#28242b',
  cream = '#f3e3c6',
  wood = '#49291f',
  gold = '#bb7740',
  iron = '#3a3739',
  concrete = '#a39687',
  plaster = ['#ebc886', '#9dc0c3', '#c88671', '#eedfc6', '#8eafa0', '#c1afa2', '#dda162', '#bbd0cc'];
const sides = [1, -1];
const rows: ShopKind[][][] = [
  [
    [
      'gold',
      'optics',
      'lodge',
      'home',
      'art',
      'shutter',
      'fruit',
      'kirana',
      'barber',
      'dress',
      'tea',
      'home',
    ],
    [
      'cycle',
      'momo',
      'dress',
      'book',
      'hardware',
      'dental',
      'fabric',
      'kirana',
      'medicine',
      'mobile',
      'home',
    ],
  ],
  [
    ['art', 'home', 'bakery', 'kirana', 'flower', 'fruit'],
    ['medicine', 'barber', 'sweet', 'shutter', 'home', 'momo'],
  ],
  [
    ['fabric', 'tea', 'kirana', 'shutter', 'dress', 'book', 'mobile'],
    ['home', 'medicine', 'barber', 'spices', 'home', 'bakery', 'kirana'],
  ],
  [],
  [
    ['gate', 'home', 'spices', 'medicine', 'shutter', 'clay'],
    ['kirana', 'home', 'flower', 'dental', 'fabric', 'clay'],
  ],
  [
    ['home', 'shutter', 'kirana', 'dress', 'fruit'],
    ['clay', 'art', 'spices', 'home', 'tea'],
  ],
  [
    ['phone', 'shutter', 'mobile', 'home', 'kirana'],
    ['home', 'clay', 'spices', 'home', 'flower'],
  ],
  [
    ['spices', 'home', 'kirana', 'shutter', 'dress', 'medicine'],
    ['kirana', 'clay', 'tea', 'book', 'fabric', 'sweet'],
  ],
  [
    ['lokta', 'paint', 'tea', 'home', 'dress', 'book', 'sweet', 'barber'],
    ['kirana', 'spices', 'flower', 'tea', 'home', 'momo', 'shutter', 'dental'],
  ],
  [
    ['kirana', 'clay', 'kirana', 'clay', 'kirana', 'clay'],
    ['spices', 'flower', 'home', 'medicine', 'dental', 'art', 'lokta'],
  ],
];
type Front = {
  x: number;
  z: number;
  angle: number;
  size: number;
  style: number;
  kind: ShopKind;
  yard: boolean;
  sidewalk: boolean;
};
export const fronts: Front[] = [];
const counts = rows.map(() => [0, 0]);
runs.forEach(({ a }, i) => {
  if (a.district === 3) return;
  sides.forEach((side, j) => {
    const l = inset(i, side),
      r = inset(i + 1, side);
    const dx = r.x - l.x,
      dz = r.z - l.z,
      span = Math.hypot(dx, dz);
    const n = Math.max(1, Math.round(span / 5.82));
    const kinds = rows[a.district][j];
    for (let k = 0; k < n; k++) {
      const index = counts[a.district][j]++,
        t = (k + 0.5) / n;
      const x = l.x + t * dx,
        z = l.z + t * dz;
      const yard =
        (a.district === 0 && index === 6 && j === 0) ||
        (a.district === 1 && index === 0 && j === 1) ||
        (a.district === 2 && index < 2 && j === 1);
      const kind = span / n < 4 ? 'home' : kinds[index % kinds.length];
      const old = a.district >= 4;
      const style =
        a.district === 9 && j === 0
          ? 8
          : old && kind === 'home'
            ? 9
            : old && index % 4 !== 3
              ? 8 + ((index + j) % 4)
              : (i * 3 + k + 3 * j) % 8;
      fronts.push({
        x,
        z,
        angle: Math.atan2(dx, dz) - (side * Math.PI) / 2,
        size: span / n / 5.8,
        style,
        kind,
        yard,
        sidewalk: a.district < 3,
      });
    }
  });
});
function windowBay(m: VillageMesh, x: number, y: number, old: boolean, style: number) {
  const frame = old ? wood : style % 2 ? '#e5dbc9' : '#314d55';
  m.box(x, y, 0.062, 1.47, 1.79, 0.13, frame);
  m.box(x, y + 0.11, 0.14, 1.28, 1.57, 0.086, old ? '#221718' : '#364657');
  m.box(x, y - 0.04, 0.145, 1.71, 0.1, 0.34, old ? gold : cream);
  m.box(x, y + 1.3, 0.2, 1.43, 0.052, 0.062, frame);
  if (old) {
    m.box(x, y + 1.79, 0.14, 1.84, 0.1, 0.35, gold);
    for (const s of sides) {
      m.box(x + s * 0.887, y, 0.08, 0.325, 1.76, 0.16, style % 2 ? '#763829' : '#347269');
      for (let i = 0; i < 6; i++) {
        const u = x - 0.622 + i * 0.216;
        m.branch([u, y + 0.119, 0.192], [u + s * 0.54, y + 0.889, 0.192], 0.017, 0.017, '#955636');
        m.branch([u, y + 1.67, 0.194], [u + s * 0.54, y + 0.889, 0.194], 0.017, 0.017, '#955636');
      }
    }
  } else {
    for (const s of sides) m.box(x + s * 0.246, y, 0.192, 0.049, 1.75, 0.041, frame);
    if (style % 3 === 0)
      for (let i = -3; i < 4; i++) m.box(x + i * 0.174, y + 0.092, 0.236, 0.027, 1.54, 0.038, black);
  }
}
export function facade(style: number) {
  const m = villageMesh(true),
    old = style >= 8,
    brick = old ? style !== 9 : style === 2 || style === 5;
  const wall = brick ? (style % 2 ? '#9c4933' : '#ae5238') : plaster[style % 8];
  const levels = old ? 2 : 2 + (style % 3);
  const h = 3.72 + levels * 2.87;
  m.box(0, -0.18, -3.44, 5.86, h + 0.18, 3.84, wall);
  m.box(0, 3.68, -0.79, 5.86, h - 3.68, 1.68, wall);
  for (let i = 0; i < levels; i++) {
    const y = 3.76 + i * 2.87;
    m.box(0, y - 0.107, -0.11, 5.89, 0.164, 0.61, old ? wood : concrete);
    for (const x of [-1.87, 0, 1.87]) windowBay(m, x, y + 0.443, old, style);
    if (!old && (i + style) % 2 === 1) {
      m.box(0, y - 0.07, 0.59, 5.46, 0.145, 1.29, cream);
      for (const d of [0.23, 0.92, 1.03]) m.box(0, y + d, 1.163, 5.39, 0.048, 0.043, black);
      for (let j = -12; j <= 12; j++) m.box(j * 0.22, y, 1.156, 0.032, 1.02, 0.042, iron);
      for (const s of sides) m.box(2.66 * s, y + 0.92, 0.62, 0.049, 0.048, 1.05, iron);
      if (!i) bouquet(m, 1.87, y + 0.09, 0.86, '#dc3444');
      if (i === 1) {
        m.box(0, y + 1.9, 0.71, 4.72, 0.024, 0.025, iron);
        for (let j = 0; j < 5; j++)
          m.box(
            (j - 2) * 0.8,
            y + 0.99,
            0.73,
            0.64,
            0.91,
            0.03,
            [cream, '#77385e', '#bd4332', '#265575', '#d89a28'][j],
          );
      }
    }
  }
  if (old) {
    for (const y of [3.56, h]) {
      for (let j = 0; j < 4; j++)
        m.box(0, y + j * 0.081, 0.16 + j * 0.062, 5.88, 0.083, 0.52, j === 1 ? gold : wood);
      for (let j = -8; j <= 8; j++) m.box(j * 0.343, y - 0.13, 0.331, 0.128, 0.157, 0.23, '#744021');
    }
    m.box(0, h + 0.27, -2, 6.01, 0.22, 6.13, '#37252a');
  } else {
    m.box(0, h, -2.49, 6.02, 0.21, 5.88, cream);
    m.box(-0.97, h, -2.57, 2.7, 2.17, 2.92, wall);
    m.box(-0.97, h + 2.17, -2.57, 2.96, 0.14, 3.19, concrete);
    m.branch([1.47, h + 0.197, -1.61], [1.47, h + 1.76, -1.61], 0.68, 0.68, black);
    m.branch([1.47, h + 1.76, -1.61], [1.47, h + 1.91, -1.61], 0.68, 0.019, iron);
    for (let i = 0; i < 5; i++)
      m.branch([1.47, h + 0.36 + i * 0.29, -1.61], [1.47, h + 0.42 + i * 0.29, -1.61], 0.705, 0.705, iron);
    if (style % 2 === 0) {
      m.box(1.72, 3.92, 0.48, 1.066, 0.717, 0.48, '#c5c1b1');
      m.branch([1.53, 4.29, 0.724], [1.53, 4.29, 0.731], 0.283, 0.01, iron);
      for (let j = -3; j <= 3; j++) m.box(1.53, 4.29 + j * 0.072, 0.743, 0.53, 0.026, 0.025, steel);
    }
  }
  m.box(2.687, 0.21, 0.269, 0.089, h, 0.098, '#d5cbbb');
  for (let j = 1; j < h; j += 2.12) m.box(2.687, j, 0.269, 0.124, 0.068, 0.134, black);
  return m.vertices();
}
const steel = '#acb3b5';
function pole(m: VillageMesh, p: V, id: number) {
  const [x, , z] = p;
  m.box(x, 0.1, z, 0.29, 5.8, 0.26, concrete);
  m.box(x, 0.08, z, 0.47, 0.42, 0.43, '#72665d');
  for (const y of [0.84, 1.37, 4.77, 5.5]) m.box(x, y, z, 0.32, 0.14, 0.31, iron);
  m.box(x, 5.46, z, 1.47, 0.09, 0.138, black);
  for (let i = -2; i <= 2; i++) m.box(x + i * 0.3, 5.52, z, 0.125, 0.206, 0.113, '#e1d7bc');
  if (id % 4 === 1) {
    m.box(x, 3.56, z, 1.53, 1.39, 0.89, '#778387');
    for (let i = -6; i < 7; i++) m.box(x + 0.109 * i, 3.61, z, 0.052, 1.29, 1.04, steel);
    m.box(x, 2.5, z, 0.46, 0.67, 0.42, '#254238');
  } else if (id % 3 === 0) {
    m.box(x, 5.89, z, 1.28, 0.09, 0.88, '#273d52');
    for (let i = -2; i < 3; i++) m.box(x + i * 0.232, 5.977, z, 0.017, 0.012, 0.858, steel);
    m.box(x, 4.81, z, 0.21, 0.147, 0.824, '#fff4bf');
  }
  for (let j = 0; j < 12; j++) {
    const at = (k: number): V => [
      x + 0.339 * Math.sin((k * Math.PI) / 6),
      4.57 + 0.339 * Math.cos((k * Math.PI) / 6),
      z + 0.18,
    ];
    m.branch(at(j), at(j + 1), 0.034, 0.034, black);
  }
}
function cables(m: VillageMesh, a: V, b: V, n: number) {
  for (let j = 0; j < n; j++) {
    const sag = 0.41 + 0.086 * j;
    const at = (t: number): V => [
      a[0] + t * (b[0] - a[0]) + 0.119 * j,
      a[1] + t * (b[1] - a[1]) - 0.09 * j - 4 * t * (1 - t) * sag,
      a[2] + t * (b[2] - a[2]) + 0.108 * j,
    ];
    for (let k = 0; k < 5; k++) {
      const l = at(k / 5),
        r = at((k + 1) / 5);
      const down = ([x, y, z]: V): V => [x, y - 0.034, z];
      m.quad(l, r, down(r), down(l), black);
      m.quad(l, r, [r[0] + 0.034, r[1], r[2] - 0.034], [l[0] + 0.034, l[1], l[2] - 0.034], black);
    }
  }
}
export function streetscape() {
  const m = villageMesh(true),
    paint = villageMesh(true),
    asphalt = villageMesh(true),
    stone = villageMesh(true);
  let previous: V | undefined;
  for (const [i, r] of runs.entries()) {
    const { district } = r.a,
      paved = district < 4 || district === 7 || district === 8;
    const sidewalk = district < 3;
    const point = (side: number, t: number, h: number, margin = 0): V => {
      const a = inset(i, side, margin),
        b = inset(i + 1, side, margin);
      return [a.x + t * (b.x - a.x), h, a.z + t * (b.z - a.z)];
    };
    const strip = (
      mesh: VillageMesh,
      s: number,
      a: number,
      b: number,
      y: number,
      c: string,
      t = 0,
      u = 1,
    ) => {
      if (s > 0) [a, b] = [b, a];
      mesh.quad(point(s, t, y, a), point(s, u, y, a), point(s, u, y, b), point(s, t, y, b), c);
    };
    const surface = paved ? asphalt : stone;
    surface.quad(
      point(-1, 0, 0.076),
      point(-1, 1, 0.076),
      point(1, 1, 0.076),
      point(1, 0, 0.076),
      paved ? '#5d5860' : district === 9 ? '#aba098' : '#b5a798',
    );
    for (const s of sides) {
      if (sidewalk) {
        strip(stone, s, -0.06, 1.89, 0.175, '#baaa98');
        strip(m, s, 1.99, 2.065, 0.081, '#efb93b');
        const n = Math.round(r.span / 0.84);
        for (let j = 0; j < n; j++) {
          const c = j % 2 ? '#484245' : '#ded5c4';
          strip(m, s, 1.71, 1.9, 0.184, c, j / n, (j + 1) / n);
          m.quad(
            point(s, j / n, 0.184, 1.9),
            point(s, (j + 1) / n, 0.184, 1.9),
            point(s, (j + 1) / n, 0.075, 1.9),
            point(s, j / n, 0.075, 1.9),
            c,
          );
        }
      }
      // Offset bands of shade under the projecting shop floors.
      strip(surface, s, sidewalk ? 2.1 : 0, sidewalk ? 2.57 : 0.65, 0.079, paved ? '#5c5353' : '#837771');
      if (district === 3 || (sidewalk && i % 3 === 1 && s > 0)) {
        const a = point(s, 0, 0, 0.28),
          b = point(s, 1, 0, 0.28);
        for (let k = 0; k <= 7; k++) {
          const u = a[0] + (k * (b[0] - a[0])) / 7,
            v = a[2] + (k * (b[2] - a[2])) / 7;
          m.box(u, 0.08, v, 0.148, 1.07, 0.148, iron);
          m.box(u, 1.15, v, 0.17, 0.09, 0.17, district === 3 ? gold : cream);
        }
        for (const y of [0.44, 0.79, 1.12]) m.branch([a[0], y, a[2]], [b[0], y, b[2]], 0.038, 0.038, iron);
      }
    }
    if (paved) {
      const n = Math.round(r.span / 4.4);
      const dash = (s: number, t: number): V => [
        r.a.x + r.dx * t + s * 0.059 * r.dz,
        0.085,
        r.a.z + r.dz * t - s * 0.059 * r.dx,
      ];
      for (let j = 0; j < n; j++) {
        const t = ((j + 0.23) * r.span) / n,
          u = ((j + 0.65) * r.span) / n;
        paint.quad(dash(-1, t), dash(-1, u), dash(1, u), dash(1, t), '#eee8d8');
      }
    }
    const side = district >= 4 ? -1 : 1;
    const p = point(side, 0, 5.58, 0.488);
    if (i === 0) continue;
    if (district !== 3) {
      pole(m, p, i);
      if (i % 2 === 0) cables(m, p, point(-side, 0.37, 5.15), 3);
    }
    if (previous) cables(m, previous, p, district === 3 ? 2 : 6);
    previous = p;
  }
  for (const s of sides) {
    m.box(bridge.x + s * 4.36, -0.41, bridge.z, 0.36, 0.51, 18, '#786c60');
    for (let j = 0; j < 3; j++)
      m.box(bridge.x + s * 4.33, -1, bridge.z - 8 + 8 * j, 0.61, 1, 0.72, '#7a7066');
  }
  // Oil lamps sit in three tiers beside the small stone shrine at the foot.
  for (const s of [-1, 1]) m.box(-5.6 + s * 0.74, 0, 3.83, 0.056, 1.48, 0.058, iron);
  for (let i = 0; i < 3; i++) {
    const y = 0.42 + i * 0.426;
    m.box(-5.6, y, 3.83, 1.63, 0.076, 0.48, iron);
    for (let j = 0; j < 7; j++) {
      const x = -6.21 + j * 0.207;
      m.branch([x, y + 0.073, 3.83], [x, y + 0.16, 3.83], 0.045, 0.087, gold);
      m.crown(x, y + 0.18, 3.83, 0.047, '#ffbe54');
    }
  }
  for (const f of fronts)
    if (f.yard) {
      const cx = f.x - 2.42 * Math.sin(f.angle),
        cz = f.z - 2.42 * Math.cos(f.angle);
      m.box(cx, 0.04, cz, 5.89, 0.129, 5.93, '#829454');
      for (let j = 0; j < 126; j++) {
        const x = cx + 2.7 * Math.sin(j * 38.412),
          z = cz + 2.64 * Math.cos(j * 92.1);
        m.tri(
          [x - 0.065, 0.17, z],
          [x + 0.07, 0.17, z],
          [x + 0.035, 0.27 + (j % 6) * 0.049, z + 0.04],
          j % 2 ? '#9ab256' : '#607d35',
        );
      }
    }
  return { paint: paint.vertices(), fixtures: m.vertices(), asphalt: asphalt.vertices(), stone: stone.vertices() };
}

// A curled dog at the end of the shop row, with the muzzle resting on a paw.
export function sleepingDog() {
  const m = villageMesh(true),
    coat = '#ba7746',
    tan = '#f4d7a3';
  m.crown(0, 0.218, -0.144, 0.27, coat);
  m.crown(0.026, 0.226, 0.141, 0.26, coat);
  m.crown(-0.041, 0.31, 0.013, 0.191, '#77402c');
  m.crown(0.153, 0.215, -0.22, 0.213, tan);
  m.branch([0.16, 0.177, -0.23], [0.274, 0.122, 0.084], 0.091, 0.059, tan);
  m.crown(0.19, 0.221, 0.183, 0.179, coat);
  m.crown(0.255, 0.16, 0.081, 0.105, tan);
  m.crown(0.298, 0.176, 0.023, 0.051, black);
  m.crown(0.327, 0.26, 0.247, 0.088, wood);
  m.box(0.324, 0.241, 0.126, 0.026, 0.017, 0.061, wood);
  m.branch([0.079, 0.153, -0.293], [0.286, 0.103, -0.234], 0.061, 0.078, coat);
  m.branch([0.286, 0.103, -0.234], [0.369, 0.078, -0.059], 0.078, 0.04, tan);
  return m.vertices();
}
export function microbus(patrol = false) {
  const m = villageMesh(true);
  m.box(0, 0.32, 0, 1.78, 1.67, 4.28, patrol ? '#e8eff2' : cream);
  if (patrol) {
    m.box(0, 2.07, 0.45, 1.32, 0.085, 0.36, black);
    for (const s of sides) {
      m.box(s * 0.35, 2.15, 0.45, 0.64, 0.16, 0.32, s > 0 ? '#ff4343' : '#277cfe');
      m.box(s * 0.888, 0.33, 0, 0.06, 0.68, 4.28, '#174792');
      m.box(0, 0.86, 2.186 * s, 1.74, 0.23, 0.032, '#174792');
    }
    letters(m, 'POLICE', 0.894, 2.211, 0.142, '#fff4bf');
  }
  m.box(0, 1.96, 0, 1.74, 0.115, 4.21, steel);
  for (const s of sides) {
    const x = s * 0.894;
    for (const [y, h, c] of [
      [0.65, 0.133, '#337598'],
      [0.82, 0.042, '#d54126'],
      [0.88, 0.055, '#edaf36'],
    ] as const)
      m.box(x, y, 0, 0.027, h, 4.29, c);
    for (let j = 0; j < 4; j++) m.box(x, 1.104, -1.54 + j * 1.028, 0.035, 0.726, 0.945, '#253949');
    for (const z of [-1.314, 1.314]) {
      m.branch([x * 0.85, 0.333, z], [x * 1.068, 0.333, z], 0.326, 0.326, black);
      m.branch([x * 1.068, 0.333, z], [x * 1.085, 0.333, z], 0.326, 0.172, black);
      m.branch([x * 1.085, 0.333, z], [x * 1.096, 0.333, z], 0.172, 0.001, steel);
    }
    m.box(0, 1.084, s * 2.146, 1.66, 0.76, 0.043, '#263343');
    m.box(0, 0.311, s * 2.146, 1.8, 0.16, 0.111, black);
    m.box(0, 0.503, s * 2.146, 0.571, 0.182, 0.065, '#9d3024');
    for (const t of sides)
      m.box(t * 0.691, 0.689, s * 2.146, 0.27, 0.186, 0.058, s === 1 ? '#fff4bf' : '#b93622');
  }
  return m.vertices();
}
