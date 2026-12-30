import { schoolFenceX } from './lakesidePath';
import { villageMesh, type VillageMesh, type V } from '../lounge/mesh';
import { island, bridgeHeight, bridgeZ, farFoot, foot, stairs, landing, tread } from './jamalPath';
import { signs } from './templeCarving';
import { turn } from './chaityas';
import { letters } from './shops';
import { label } from './pasal';
const chalk = '#fff6e4',
  brick = '#a2442e',
  ochre = '#ffbc15',
  iron = '#414244',
  stone = '#b29a82';
export function skybridge() {
  const m = villageMesh(true),
    half = 16 * tread,
    run = half * 2 + landing,
    mid = bridgeHeight / 2;
  for (const dir of signs) {
    const base = dir === 1 ? farFoot : foot;
    const x = (d: number) => base + dir * d;
    for (const { start, depth, y } of stairs) {
      m.box(x(start + depth / 2), 0, bridgeZ, depth, y - 0.08, 3.55, brick);
      m.box(x(start), y - 0.17, bridgeZ, 0.016, 0.095, 3.28, '#938679');
      m.box(x(start + depth / 2), y - 0.08, bridgeZ, depth + 0.015, 0.08, 3.26, stone, '#e4cead');
    }
    for (const s of signs) {
      const z = bridgeZ + s * 1.668;
      for (const [a, b, h, k] of [
        [0, half, 0, mid],
        [half, half + landing, mid, mid],
        [half + landing, run, mid, bridgeHeight],
      ]) {
        for (const [lo, hi, r, c] of [
          [-0.18, 0.89, 0.119, ochre],
          [0.86, 0.99, 0.157, '#ffe04b'],
          [0.07, 0.127, 0.142, '#c1780b'],
          [0.19, 0.246, 0.151, '#ffe167'],
        ] as const) {
          for (const t of signs) {
            const d = z + t * r;
            m.quad([x(a), h + lo, d], [x(b), k + lo, d], [x(b), k + hi, d], [x(a), h + hi, d], c);
          }
          m.quad(
            [x(a), h + hi, z - r],
            [x(b), k + hi, z - r],
            [x(b), k + hi, z + r],
            [x(a), h + hi, z + r],
            c,
          );
          m.box(x(a), h + lo, z, 0.038, hi - lo, 2 * r, c);
        }
      }
      m.box(x(8.93), 0, bridgeZ + s * 1.79, 1.26, 2.376, 0.096, '#4b2223');
      for (let i = 0; i < 6; i++)
        m.box(x(8.45 + i * 0.191), 0.115, bridgeZ + s * 1.849, 0.16, 2.137, 0.038, '#7c3826');
    }
    m.box(x(11.48), 0, bridgeZ, 1.38, bridgeHeight, 3.62, brick);
    for (const s of signs) m.box(x(11.48), 0, bridgeZ + s * 1.736, 1.401, bridgeHeight, 0.166, chalk);
    for (const y of [0.18, 3.46, 4.79]) m.box(x(11.48), y, bridgeZ, 1.45, 0.162, 3.785, chalk);
  }
  m.box(-393, bridgeHeight - 0.528, bridgeZ, 16, 0.528, 3.52, '#695047', '#cabba7');
  for (const s of signs) {
    const z = bridgeZ + s * 1.699;
    m.box(-393, bridgeHeight - 0.506, z, 16, 0.942, 0.224, '#38303c');
    for (let j = 0; j < 57; j++)
      m.box(-400.96 + j * 0.284, bridgeHeight + 0.431, z, 0.043, 0.663, 0.068, iron);
    m.box(-393, bridgeHeight + 1.052, z, 16, 0.089, 0.174, ochre);
  }
  return m.vertices();
}
export function bridgeSign() {
  const m = villageMesh(true);
  letters(m, 'BHOTAHITY', -0.169, 0, 0.44, chalk, -2.41);
  label(m, 'भोटाहिटी', 2.01, -0.244, 0, 0.559, chalk);
  return m.vertices();
}
function fence(m: VillageMesh, x: number, z: number, alongX: boolean, n: number, white: boolean) {
  for (let i = 0; i < n; i++) {
    const a = x - (alongX ? i * 3 : 0),
      b = z + (alongX ? 0 : i * 3);
    const bar = (u: number, y: number, w: number, h: number, d: number, c: string) =>
      m.box(a - (alongX ? u : 0), y, b + (alongX ? 0 : u), alongX ? w : d, h, alongX ? d : w, c);
    bar(0, 0, 0.42, 2.461, 0.441, white ? chalk : brick);
    bar(0, 2.437, 0.556, 0.116, 0.553, chalk);
    bar(1.5, 0, 3, 0.704, 0.231, white ? '#eddfc4' : brick);
    bar(1.5, 2.023, 3, 0.084, 0.092, iron);
    for (let j = 1; j < 14; j++) bar(0.211 * j, 0.69, 0.045, 1.55, 0.063, iron);
  }
}
export function whiteHall() {
  const m = villageMesh(true);
  m.box(-374, 0, -59.7, 15, 14.88, 10.24, chalk);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      const y = 0.53 + j * 3.68,
        z = -63.08 + i * 3.26;
      m.box(-381.56, y, z, 0.13, 2.81, 2.11, '#dedace');
      m.box(-381.68, y + 0.16, z, 0.14, 2.29, 1.71, '#364554');
      m.box(-381.77, y + 1.74, z, 0.09, 0.084, 1.72, iron);
      m.box(-381.78, y + 0.19, z, 0.09, 2.18, 0.08, iron);
    }
  for (const y of [3.6, 7.31, 10.98, 14.69]) {
    m.box(-374, y, -59.7, 15.71, 0.262, 11.038, '#dad4c7', chalk);
    m.box(-374, y + 0.27, -59.7, 15.42, 0.164, 10.67, chalk);
    for (const x of [-378.11, -373.41]) {
      m.box(x, y - 2.83, -64.88, 1.564, 2.63, 0.24, '#d8d1c2');
      m.box(x, y - 2.711, -65.029, 1.24, 2.369, 0.092, '#343138');
      m.box(x, y - 1.02, -65.096, 1.24, 0.071, 0.063, iron);
      if (y < 10) continue;
      for (const h of [0, 0.744]) m.box(x, y - 2.902 + h, -65.264, 2.119, 0.141, 0.886, chalk);
      for (let i = -4; i <= 4; i++)
        m.branch(
          [x + 0.214 * i, y - 2.79, -65.653],
          [x + 0.214 * i, y - 2.141, -65.653],
          0.086,
          0.047,
          '#f8f1dc',
        );
    }
    for (let i = 0; i < 5; i++) m.box(-366.46, y - 2.65, -56 - i * 1.76, 0.12, 2.129, 0.867, iron);
  }
  fence(m, schoolFenceX + 9, -70, true, 3, true);
  fence(m, schoolFenceX, -70, false, 10, true);
  for (let j = 0; j < 15; j++) m.box(-369.18 - j * 0.349, 0, -70.9, 0.059, 2.61, 0.082, iron);
  for (let j = 0; j < 9; j++) m.box(-371.62, 0.26 + j * 0.284, -70.9, 5.071, 0.059, 0.121, iron);
  for (let i = 0; i < 4; i++) {
    const x = -371.19 - 0.567 * i;
    m.box(x, 0.07, -72.097, 0.56, 0.582, 0.683, '#ad6642');
    for (let j = 0; j < 12; j++)
      m.crown(
        x + ((j % 4) - 1.5) * 0.129,
        0.684,
        -72.312 + 0.161 * Math.floor(j / 4),
        0.086,
        ['#be4427', '#e9b341', '#85a93e', '#a63627'][i],
      );
  }
  return m.vertices();
}
function palm(m: VillageMesh, x: number, z: number) {
  m.branch([x, 0.45, z], [x, 1.944, z], 0.207, 0.126, '#745033');
  for (let j = 0; j < 15; j++) {
    const pt = (r: number, y: number, t = 0): V => [
      x + r * Math.cos(2.4 * j + t),
      y,
      z + r * Math.sin(2.4 * j + t),
    ];
    const y = 2.27 + 0.45 * Math.sin(j * 4.7);
    for (const s of signs)
      m.quad(
        pt(0, 1.79),
        pt(0.879, y, s * 0.196),
        pt(1.564, y - 0.88),
        pt(0.81, y - 0.066),
        s > 0 ? '#7d9933' : '#46702b',
      );
  }
}
const gold = '#f3be55';
export function divider() {
  const m = villageMesh(true);
  for (const [w, h, y, c] of [
    [1.88, 0.51, 0, brick],
    [island.radius, 0.103, 0.51, chalk],
    [1.821, 0.082, 0.613, '#64852d'],
  ] as const) {
    m.box(0, y, 0, 2 * w, h, 2 * island.halfLength, c);
    for (const s of signs)
      turn(
        m,
        0,
        y,
        island.halfLength * s,
        w,
        [
          [h, w, c],
          [0.001, 0.001, c],
        ],
        24,
      );
  }
  for (const s of signs) palm(m, 0, s * 2.48);
  for (let i = 0; i < 52; i++)
    m.crown(
      1.41 * Math.sin(i * 2.41),
      0.746,
      3.04 * Math.cos(i * 2.41),
      0.167,
      i % 3 ? '#7e9c38' : '#ffc63c',
    );
  for (const [y, w, h, c] of [
    [0.69, 1.74, 0.24, brick],
    [0.93, 1.45, 0.23, '#77392c'],
    [1.16, 1.023, 1.37, brick],
    [2.53, 1.371, 0.153, '#863c25'],
    [2.68, 1.19, 0.104, gold],
  ] as const)
    m.box(0, y, 0, w, h, w, c);
  m.box(0, 1.433, 0.535, 0.736, 0.687, 0.068, '#442829');
  for (let j = 0; j < 3; j++) m.box(0, 1.663 + j * 0.109, 0.581, 0.46, 0.021, 0.021, gold);
  turn(m, 0, 2.772, 0, 0.475, [
    [0.428, 0.496, '#b87734'],
    [0.22, 0.183, gold],
    [0.136, 0.191, '#985221'],
  ]);
  m.crown(0, 3.71, 0, 0.328, '#cc8235');
  m.box(0, 3.681, 0.319, 0.079, 0.124, 0.102, gold);
  turn(m, 0, 3.834, 0, 0.305, [
    [0.062, 0.374, '#87502e'],
    [0.212, 0.212, gold],
    [0.069, 0.01, '#ffc870'],
  ]);
  m.box(-1.98, 0.682, 0, 0.083, 2.771, 0.081, iron);
  m.box(-1.98, 2.422, 0, 1.433, 0.973, 0.082, chalk);
  m.box(-1.98, 2.465, 0.054, 1.343, 0.891, 0.064, '#25678a');
  // Two-way traffic: an arrow each way.
  for (const s of signs) {
    const y = 2.9 + s * 0.19;
    m.box(-1.98 + s * 0.12, y - 0.045, 0.093, 0.78, 0.09, 0.032, chalk);
    m.tri([-1.98 - s * 0.56, y, 0.117], [-1.98 - s * 0.22, y + 0.17, 0.117], [-1.98 - s * 0.22, y - 0.17, 0.117], chalk);
  }
  return m.vertices();
}

// Keep the pavement visible even where a single long triangle would span the
// entire view and cross the near plane. All adjoining panels share their edges.
export function pave(m: VillageMesh, x: number, z: number, w: number, d: number, color: string, y = 0) {
  const right = x + w / 2, end = z + d / 2;
  for (let a = x - w / 2; a < right; a += 6) {
    for (let b = z - d / 2; b < end; b += 6) {
      const c = Math.min(a + 6, right), e = Math.min(b + 6, end);
      m.quad([a, y, b], [a, y, e], [c, y, e], [c, y, b], color);
    }
  }
}

export function roadway() {
  const m = villageMesh(true);
  pave(m, -338, -75, 94, 36, '#dcb48b');
  // South of z -84 the road surface belongs to kantiBend.ts.
  pave(m, -393, -57, 16, 54, '#736e6b');
  m.box(-421, -0.214, -80, 40, 0.214, 22, '#818059');
  m.box(-421, -0.085, -80, 40, 0.086, 18, '#706d69');
  m.box(-421, -0.083, -73.744, 40, 0.087, 5.428, '#c6b399');
  for (let i = 0; i < 37; i++) m.box(-404.4 - i, 0.003, -76.512, 1, 0.134, 0.17, i % 2 ? iron : chalk);
  fence(m, -403, -68, true, 12, false);
  fence(m, -403, -92, true, 12, false);
  for (const s of signs) {
    if (s > 0) m.box(-372, -0.268, -80, 26, 0.201, 100, '#8e925e');
    for (let i = 0; i < 16; i++) {
      // The school frontage now has a single continuous pavement in lakeside.ts.
      if (s > 0 && i > 0) break;
      if (s < 0) break; // the bend's own pavement carries on from here
      const z = -72;
      m.box(-384.32, -0.17, z, 1.361, 0.291, 2.676, '#b39878', '#d2b693');
      m.box(-384.95, 0, z, 0.146, 0.142, 2.676, i % 2 ? chalk : iron);
    }
    // Two lanes each way: dashes between them, a double line down the middle.
    for (let i = 0; i < 12; i++) m.box(-393 + s * 3.4, 0.014, -80 + 4.38 * i, 0.095, 0.008, 1.979, '#fef0d9');
    m.box(-393 + s * 0.14, 0.006, -57, 0.1, 0.008, 54, '#fef0d9');
    for (let i = 0; i < 40; i++) m.box(-401.5 - i, 0, -80 + s * 9, 1, 0.173, 0.34, i % 2 ? chalk : iron);
    for (let i = 0; i < 7; i++) {
      const x = -403 - i * 5.73,
        z = -80 + s * 9.31;
      m.branch([x, 0, z], [x, 6.81, z], 0.073, 0.048, chalk);
      m.branch([x, 5.58, z], [x, 6.52, z - s * 0.624], 0.052, 0.045, chalk);
      m.branch([x, 6.81, z], [x, 6.133, z - s * 2.146], 0.055, 0.033, chalk);
      m.box(x, 6.13, z - s * 2.124, 0.17, 0.071, 0.641, '#fff6cb');
    }
  }

  // A painted band around the trunk beside the yellow parapet.
  turn(m, -382, 0, -77.36, 0.395, [
    [0.72, 0.39, brick],
    [0.54, 0.405, chalk],
    [0.084, 0.351, brick],
  ]);
  for (let j = 0; j < 8; j++) {
    const a = j * 2.39,
      x = -382 + 2.31 * Math.sin(a),
      z = -77.36 + 2.035 * Math.cos(a);
    m.branch([-382, 3.93, -77.36], [x, 7.88, z], 0.163, 0.064, '#694436');
    m.crown(x, 8.14 + 0.633 * Math.sin(a), z, 1.858, j % 2 ? '#487249' : '#639044');
  }
  for (let i = 0; i < 5; i++) {
    const x = -441 - (i % 3) * 2,
      h = 8 + (i % 4) * 3,
      z = -111 + i * 8;
    m.box(x, -1, z, 6, h, 8, i % 3 ? '#dbc9ae' : '#9f6148');
    for (let k = 2; k < h - 2; k += 3) m.box(x + 3, k, z, 0.11, 1.416, 6.82, '#5d686b');
  }
  return m.vertices();
}
