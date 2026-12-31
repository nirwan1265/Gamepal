import { body } from '../lounge/loft';
import { letters } from './shops';
import { villageMesh, type V } from '../lounge/mesh';
import {
  margStart,
  dividerWidth,
  circleZ,
  crossings,
  medianEnd,
  fenceSpans,
  gateZ,
  lamps,
  trees,
  treeX, avenueTree,
} from './avenue';
import { house } from './district';

const iron = '#34424a',
  steel = '#969fa6',
  white = '#fff4bf',
  amber = '#ffbe54',
  marble = '#d6c9b8',
  moss = '#225630';

export function homes(id: number) {
  const m = villageMesh(true);
  house(m, 0, -4, 9.82, 8, id);
  if (id % 3 !== 1) {
    m.box(0, 2.56, -0.06, 9.95, 0.22, 1.06, id === 2 ? '#208680' : '#953528');
    for (const x of [-4.7, 4.7]) m.box(x, 0, 0.34, 0.12, 2.59, 0.12, iron);
    for (const x of [-3, 3]) {
      m.box(x, 0.47, 0.22, 1.83, 0.36, 0.39, '#a84d2f');
      for (let i = -2; i <= 2; i++) m.crown(x + i * 0.36, 0.91, 0.28, 0.28, i % 2 ? '#52873a' : '#b85952');
    }
  }
  if (id % 2) {
    m.box(0, 5.23, 0.1, 6, 0.22, 0.89, '#ebcd99');
    m.box(0, 6.04, 0.48, 6, 0.1, 0.1, iron);
    for (let i = -7; i <= 7; i++) m.box(i * 0.42, 5.45, 0.48, 0.06, 0.64, 0.06, iron);
  }
  return m.vertices();
}

export function street() {
  const m = villageMesh(true),
    d = gateZ - margStart;
  // Keep vertices on both sides of the viewer on the long straight.
  // A single full-length face can drop out when viewed across the street.
  for (let z = margStart; z < gateZ; z++) {
    for (let x = -10; x < 10; x++)
      m.quad([x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z], '#514e58');
  }
  const blackMarble = '#232737';
  for (const s of [-1, 1]) {
    // The cross street closes the retail axis at the monument.
    for (const [start, end] of [
      [margStart, circleZ - 4],
      [circleZ + 4, gateZ],
    ]) {
      for (let z = start; z < end; z += 4) {
        const length = Math.min(end - z, 4);
        m.box(
          s * 11.5,
          0,
          z + length / 2,
          5,
          0.075,
          length,
          '#b4a499',
          start > circleZ ? blackMarble : '#cdbca7',
        );
      }
    }
    m.box(s * 26, -0.22, circleZ, 32, 0.22, 8, '#514e58');
    for (let i = 0; i < 6; i++) m.box(s * (12 + i * 4), 0.008, circleZ, 2, 0.012, 0.12, '#fff2d3');
    for (let j = -3; j <= 3; j++) m.box(s * 10, 0.011, circleZ + j, 2.1, 0.011, 0.47, '#fff2d3');
    for (let i = 0; i < 6; i++) {
      m.box(s * 32.7, 0, circleZ - 3.42 + i * 1.35, 0.33, 0.85, 0.38, iron);
      m.box(s * 32.7, 0.76, circleZ - 3.42 + i * 1.35, 0.36, 0.12, 0.41, amber);
    }
    for (const outside of [-1, 1]) {
      m.box(s * 30, -0.24, circleZ + outside * 10, 32, 0.28, 12, '#cbb493');
      m.box(s * 40, 0, circleZ + outside * 9, 12, 7, 9, '#d88359');
      for (let k = 0; k < 2; k++)
        m.box(s * 40, 1.2 + k * 3, circleZ + outside * 9, 12.08, 1.44, 9.09, '#394458');
    }
    for (const [start, end] of [
      [margStart, circleZ - 4],
      [circleZ + 4, gateZ],
    ])
      m.box(s * 8.69, 0.002, (start + end) / 2, 0.12, 0.009, end - start, '#ffd483');
    for (let i = 0; i < d / 2; i++)
      if (Math.abs(margStart + 1 + 2 * i - circleZ) > 4)
        m.box(s * 9, 0.012, margStart + 1 + 2 * i, 0.19, 0.12, 2, i % 2 ? '#f3e9d3' : '#3c404b');
    for (let z = margStart + 4; z < gateZ - 5; z += 5) {
      if (z > medianEnd || Math.abs(z - circleZ) < 13 || crossings.some((c) => Math.abs(z - c) < 3)) continue;
      m.box(4.45 * s, 0.004, z, 0.11, 0.008, 2.14, '#fff4dc');
      if (z % 25 === 21) {
        const x = s * 2.4;
        m.box(x, 0.012, z, 0.15, 0.003, 1.75, '#f6edda');
        m.tri(
          [x - 0.59, 0.016, z + s * 0.62],
          [x + 0.59, 0.016, z + s * 0.62],
          [x, 0.016, z + s * 1.61],
          '#f6edda',
        );
      }
    }
    for (const z of trees) {
      if (!avenueTree(s,z)) continue;
      const x = treeX(z) * s;
      if (z < circleZ) m.box(x, 0.075, z, 1.15, 0.34, 1.39, '#934e38', moss);
      else {
        m.box(x, 0.074, z, 1.53, 0.59, 1.98, blackMarble);
        m.box(x, 0.66, z, 1.69, 0.1, 2.13, blackMarble);
        m.box(x, 0.757, z, 1.35, 0.02, 1.78, moss);
        for (const t of [-1, 1]) {
          m.box(x + t * 0.766, 0.55, z, 0.017, 0.023, 1.98, steel);
          m.box(x, 0.55, z + t * 0.99, 1.53, 0.023, 0.017, steel);
        }
      }
    }
  }
  for (const z of crossings)
    for (let j = -9; j <= 9; j++) m.box(j * 0.9, 0.005, z, 0.46, 0.01, 2.35, '#edeae0');
  // A second, tapered brick splitter with a fan palm before the roundabout.
  for (let i = 0; i < 16; i++) {
    const z = 166 + i;
    const p = (s: number, d: number, y: number): V => [s * dividerWidth(z + d), y, z + d];
    m.quad(p(-1, 0, 0.52), p(1, 0, 0.52), p(1, 1, 0.52), p(-1, 1, 0.52), '#59693d');
    for (const side of [-1, 1]) {
      for (const [y, h, c] of [
        [0, 0.16, i % 2 ? iron : '#ffc358'],
        [0.16, 0.33, '#985037'],
        [0.49, 0.08, marble],
      ] as const)
        m.quad(p(side, 0, y), p(side, 1, y), p(side, 1, y + h), p(side, 0, y + h), c);
      if (i % 2) m.crown(side * dividerWidth(z) * 0.52, 0.62, z, 0.29, i % 4 === 1 ? '#82974c' : '#3f7548');
    }
  }
  for (const z of [166, 182]) m.box(0, 0, z, 2 * dividerWidth(z), 0.53, 0.11, '#8c4736');
  m.branch([0, 0.47, 178], [0, 3.09, 178], 0.21, 0.137, '#795532');
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4;
    const leaf = (r: number, y: number, d = 0): V => [r * Math.cos(a + d), y, 178 + r * Math.sin(a + d)];
    const tip = leaf(1.35, 2.65 + (i % 4) * 0.38);
    for (const s of [-1, 1])
      m.quad(leaf(0, 3.09), leaf(0.78, 3.73, s * 0.32), tip, leaf(0.78, 3.86), s > 0 ? '#398046' : '#839740');
  }
  for (const side of [-1, 1]) {
    for (let z = margStart + 3; z < circleZ - 7; z += 16) {
      const x = side * 10.3;
      m.box(x, 0.07, z, 0.17, 7.9, 0.17, '#655e56');
      for (let k = 0; k < 6; k++) {
        const pt = (i: number): V => [
          x + k * 0.084,
          6.33 + k * 0.24 - (0.51 + k * 0.064) * Math.sin((i * Math.PI) / 6),
          z + (16 * i) / 6,
        ];
        for (let i = 0; i < 6; i++) m.branch(pt(i), pt(i + 1), 0.024, 0.024, '#292633');
      }
    }
  }
  // Each stainless-steel hoop stands on the same kerb segment as its collision.
  for (const z of fenceSpans) {
    m.box(0, 0.002, z, 0.33, 0.154, 1, '#696b6c', '#9c9da2');
    m.box(0, 0.237, z, 0.063, 0.064, 1, '#a9b4bd');
    for (const side of [-1, 1]) m.box(0, 0.151, z + side * 0.45, 0.058, 0.77, 0.062, '#d0dae3');
    for (let i = 0; i < 8; i++) {
      const edge = (n: number, r: number, x: number): V => [
        x,
        0.92 + r * Math.sin((n * Math.PI) / 8),
        z + r * Math.cos((n * Math.PI) / 8),
      ];
      for (const x of [-0.029, 0.029])
        m.quad(edge(i, 0.42, x), edge(i, 0.48, x), edge(i + 1, 0.48, x), edge(i + 1, 0.42, x), '#d0dae3');
      m.quad(
        edge(i, 0.48, -0.029),
        edge(i, 0.48, 0.029),
        edge(i + 1, 0.48, 0.029),
        edge(i + 1, 0.48, -0.029),
        '#f2f6fa',
      );
      m.quad(
        edge(i, 0.42, -0.029),
        edge(i, 0.42, 0.029),
        edge(i + 1, 0.42, 0.029),
        edge(i + 1, 0.42, -0.029),
        steel,
      );
    }
  }
  for (const z of lamps) {
    m.box(0, 0, z, 0.38, 0.6, 0.38, iron);
    m.branch([0, 0.6, z], [0, 7.14, z], 0.106, 0.071, steel);
    for (const s of [-1, 1]) {
      m.branch([0, 6.42, z], [s * 1.42, 7.57, z], 0.076, 0.062, steel);
      m.branch([s * 1.42, 7.57, z], [s * 3.32, 8, z], 0.062, 0.051, steel);
      m.box(s * 3.46, 7.94, z, 0.88, 0.13, 0.39, iron);
      m.box(s * 3.46, 7.81, z, 0.78, 0.13, 0.35, white);
      // A box has no downward face, so give the luminaire a diffuser.
      m.quad(
        [3.07 * s, 7.81, z - 0.18],
        [3.85 * s, 7.81, z - 0.18],
        [3.85 * s, 7.81, z + 0.18],
        [3.07 * s, 7.81, z + 0.18],
        white,
      );
      if (z > circleZ) {
        m.box(s * 0.49, 3.61, z, 0.94, 1.57, 0.048, s > 0 ? '#227a8d' : '#d26147');
        m.box(s * 0.49, 3.7, z, 0.82, 0.056, 0.061, amber);
        m.box(s * 0.49, 5.02, z, 0.82, 0.056, 0.061, amber);
        for (const k of [-1, 1])
          m.tri(
            [s * 0.49, 4.86, z + 0.03 * k],
            [s * 0.19, 4.16, z + 0.03 * k],
            [s * 0.79, 4.16, z + 0.03 * k],
            white,
          );
      }
    }
  }
  return m.vertices();
}

export function monument() {
  const m = villageMesh(true);
  const bronze = '#394039',
    dark = '#252f2b',
    light = '#626963',
    gold = '#d9a540';
  // Sandstone courses and clipped hedges around the pedestal.
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 44; i++) {
      const point = (k: number, h: number): V => {
        const a = ((i + j * 0.5 + k) * Math.PI) / 22;
        return [5.52 * Math.sin(a), 0.15 * j + h, 5.52 * Math.cos(a)];
      };
      m.quad(
        point(0, 0),
        point(0.99, 0),
        point(0.99, 0.142),
        point(0, 0.142),
        ['#bdaf9c', '#d0bfab', '#dbccba'][(i + 2 * j) % 3],
      );
      m.quad(point(0, 0.142), point(0.99, 0.142), point(0.99, 0.15), point(0, 0.15), '#847569');
    }
  }
  // Open the hedge at either end, keeping the bronze visible above the stairs.
  for (let i = 0; i < 48; i++) {
    const p = (r: number, y: number, j = i): V => [
      r * Math.sin((j * Math.PI) / 24),
      y,
      r * Math.cos((j * Math.PI) / 24),
    ];
    m.tri([0, 0.34, 0], p(5.53, 0.6), p(5.53, 0.6, i + 1), marble);
    m.quad(p(5.46, 0), p(5.53, 0.6), p(5.53, 0.6, i + 1), p(5.46, 0, i + 1), '#94887d');
    m.quad(p(5.47, 0.22), p(5.47, 0.29), p(5.47, 0.29, i + 1), p(5.47, 0.22, i + 1), amber);
    if (Math.abs(p(4.6, 0)[0]) > 1.93) {
      m.crown(...p(4.57, 0.77), 0.85, i % 2 ? '#477633' : '#356834');
      m.crown(...p(4.57, 1.27), 0.14, i % 2 ? '#ffbe43' : '#f85053');
    }
  }
  for (let i = 0; i < 5; i++) {
    const w = 6.2 - i * 0.6;
    m.box(0, 0.34 + i * 0.18, 0, w, 0.18, w, marble, '#fae6cf');
  }
  m.box(0, 1.24, 0, 3.15, 0.94, 3.15, '#9b9389');
  m.box(0, 1.37, 0, 2.82, 0.67, 3.2, iron);
  for (const y of [1.24, 2.18, 4.91]) {
    const w = y > 4 ? 2.21 : 3.45;
    m.box(0, y, 0, w, 0.17, w, '#efe0cc');
    m.box(0, y + 0.145, 0, w + 0.03, 0.066, w + 0.03, amber);
  }
  for (let i = 0; i < 4; i++) {
    const a = (j: number, r: number, y: number): V => [j % 3 === 0 ? -r : r, y, j % 4 < 2 ? -r : r];
    const n = (i + 1) % 4;
    m.quad(
      a(i, 1.36, 2.38),
      a(n, 1.36, 2.38),
      a(n, 0.94, 4.92),
      a(i, 0.94, 4.92),
      i % 2 ? '#b7aaa2' : marble,
    );
  }
  m.box(0, 3.62, -1.14, 1.38, 0.81, 0.11, bronze);
  for (let j = 0; j < 4; j++) m.box(0, 3.75 + j * 0.145, -1.21, 1.03 - (j % 2) * 0.21, 0.026, 0.03, gold);
  m.box(0, 5.12, 0, 1.71, 0.14, 1.35, dark);
  // The double pennant sits above the cloak, clear of the skyline.
  m.branch([-0.51, 6.82, -0.51], [-0.51, 11.63, -0.51], 0.05, 0.036, gold);
  for (const y of [10.16, 11.36]) {
    m.tri([-0.53, y, -0.53], [-0.53, y - 1.36, -0.53], [-2.31, y - 1.36, -0.53], '#1e3d73');
    m.tri([-0.61, y - 0.2, -0.53], [-0.61, y - 1.29, -0.53], [-2.08, y - 1.29, -0.53], '#d41f3b');
    m.crown(-0.95, y - 0.93, -0.54, 0.182, '#fff4dc');
  }
  // Long royal cloak, boots, sash, garlands and the arched plume.
  for (const s of [-1, 1]) {
    const foot = s > 0 ? -0.21 : 0.04;
    m.branch([s * 0.237, 5.37, foot], [s * 0.18, 6.9, 0], 0.166, 0.244, bronze);
    m.box(s * 0.237, 5.26, foot - 0.103, 0.31, 0.21, 0.53, dark);
    m.branch([s * 0.51, 7.74, 0], [s * 0.68, 5.3, 0.28], 0.16, 0.29, dark);
    m.branch([s * 0.48, 7.69, 0], [s * 0.58, 7.07, -0.12], 0.2, 0.14, bronze);
    m.branch([s * 0.58, 7.07, -0.12], [s * 0.41, 7.06 + s * 0.4, -0.52], 0.15, 0.12, light);
    m.crown(s * 0.41, 7.06 + s * 0.4, -0.52, 0.149, bronze);
  }
  m.branch([0, 6.45, 0], [0, 7.82, 0], 0.41, 0.54, bronze);
  m.branch([0, 7.82, 0], [0, 7.97, 0], 0.54, 0.21, light);
  m.branch([0, 7.86, 0], [0, 8.5, 0], 0.18, 0.22, bronze);
  m.crown(0, 8.25, -0.06, 0.35, light);
  m.branch([0, 8.35, -0.05], [0, 8.68, -0.05], 0.349, 0.315, bronze);
  m.crown(0, 8.55, -0.385, 0.113, gold);
  m.crown(0, 8.21, -0.39, 0.067, bronze);
  for (let j = 0; j < 14; j++) {
    const a = j * 0.21;
    m.crown(0.39 - 0.4 * Math.cos(a), 8.67 + 0.61 * Math.sin(a) - 0.027 * j, 0, 0.119 + j * 0.004, dark);
  }
  for (const s of [-1, 1]) {
    m.crown(s * 0.13, 8.28, -0.348, 0.045, dark);
    for (let j = 0; j <= 14; j++)
      m.crown(
        s * (0.37 - 0.0018 * j * j),
        7.92 - 0.093 * j,
        -0.5 - 0.05 * Math.sin(j * 0.26),
        0.086,
        j % 5 < 2 ? '#ffb72b' : '#de3544',
      );
  }
  return m.vertices();
}

// Parked along the kerb, leaving the inner lanes and zebra crossings open.
export function saloon(color: string, taxi = false, detailed = false) {
  const m = villageMesh(true),
    tyre = '#20232a',
    glass = '#243d51';
  if (taxi) {
    m.box(0, 1.535, -0.157, 0.59, 0.21, 0.31, '#f7bc31');
    letters(m, 'TAXI', 1.571, 0.004, 0.122, '#211a1a');
    for (const s of [-1, 1]) m.box(0.901 * s, 0.34, 0, 0.025, 0.123, 3.9, '#2f2a2b');
  }
  if (detailed) {
    // Same rounded panels as the gallery with fewer samples for passing traffic.
    body(m, [[-1.99,.29,.74,.79],[-1.68,.23,.88,.93],[-1.29,.22,.92,.94],
      [0,.22,.91,.9],[1.29,.22,.92,.94],[1.77,.24,.81,.91],[1.99,.29,.69,.8]],
      color,.32,12,2,true);
    m.box(0,.36,2,.83,.32,.05,'#161a22');
    for (let i=-5;i<=5;i++) m.box(i*.07,.38,2.03,.019,.28,.018,steel);
    m.box(0,.675,2.032,.83,.027,.021,'#e2ecf3');
    m.box(0,.51,-2.025,.51,.116,.021,'#f5d661');
    for (const side of [-1,1]) {
      m.box(side*.42,.25,-2,.2,.085,.08,steel);
      m.box(side*.42,.26,-2.05,.158,.06,.021,tyre);
      m.box(side*.92,.87,.93,.2,.045,.23,iron);
    }
  } else m.box(0, 0.24, 0, 1.8, 0.55, 3.96, color);
  m.box(0, 0.76, -0.16, 1.68, 0.14, 3.24, color);
  m.box(0, 1.45, -0.19, 1.54, 0.089, 1.97, color);
  for (const s of [-1, 1]) {
    const front = s > 0;
    const end = front ? 1.49 : -1.59,
      roof = front ? 0.8 : -1.18;
    m.quad([-0.835, 0.9, end], [0.835, 0.9, end], [0.76, 1.46, roof], [-0.76, 1.46, roof], glass);
    m.quad(
      [s * 0.84, 0.9, 1.49],
      [s * 0.84, 0.9, -1.59],
      [s * 0.76, 1.46, -1.18],
      [s * 0.76, 1.46, 0.8],
      glass,
    );
    m.branch([s * 0.84, 0.89, end], [s * 0.76, 1.47, roof], 0.057, 0.053, color);
    m.branch([-s * 0.84, 0.89, end], [-s * 0.76, 1.47, roof], 0.057, 0.053, color);
    m.branch([s * 0.84, 0.89, -0.17], [s * 0.76, 1.47, -0.17], 0.046, 0.046, iron);
    m.box(s * 0.95, 0.92, 0.94, 0.23, 0.13, 0.24, color);
    m.box(0, 0.29, s * 1.98, 1.81, 0.12, 0.09, iron);
    m.box(0, 0.43, s * 1.99, 0.61, 0.22, 0.05, front ? tyre : '#aa2235');
    for (const t of [-1, 1]) {
      m.box(t * 0.63, 0.54, s * 1.99, 0.44, 0.18, 0.06, front ? white : '#ef3a29');
      const z = t * 1.26;
      if (detailed) {
        m.box(s*.904,.76,t*.74,.026,.035,.21,steel);
        m.box(s*.906,.41,t*.74,.018,.027,1.34,steel);
        m.box(t*.63,.666,s*2.025,.405,.024,.016,front?'#fffbe2':'#ff7942');
        m.box(t*.63,.57,s*2.024,.035,.129,.016,iron);
        for(let k=0;k<7;k++){
          const a=k*2*Math.PI/7;
          m.branch([s*.998,.33,z],[s*.998,.33+.18*Math.cos(a),z+.18*Math.sin(a)],.022,.014,'#e4e8ee');
        }
        m.branch([s*.99,.33,z],[s*1.01,.33,z],.064,.052,iron);
      }
      m.branch([s * 0.79, 0.33, z], [s * 0.97, 0.33, z], 0.33, 0.33, tyre);
      m.branch([s * 0.97, 0.33, z], [s * 0.98, 0.33, z], 0.33, 0.2, tyre);
      m.branch([s * 0.98, 0.33, z], [s * 0.99, 0.33, z], 0.2, 0.01, steel);
    }
  }
  return m.vertices();
}
