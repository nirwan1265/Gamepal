import { villageMesh, type V } from '../lounge/mesh';
import { turn } from './chaityas';
import { signs } from './templeCarving';
import { letters } from './shops';
import { label } from './pasal';
import { fork } from './roundabouts';
import { flightRun, flyoverHeight, flightSteps } from './lakesidePath';

const yellow = '#feb72d',
  red = '#a24438',
  white = '#fff5dc',
  steel = '#333941';
export function flight() {
  const m = villageMesh(true);
  // Tactile strip on the pavement immediately before the first riser.
  for (let i = -4; i <= 4; i++) {
    m.box(i * 0.3, 0.073, -0.39, 0.286, 0.018, 0.53, '#e7ae39');
    for (const z of [-0.5, -0.29]) m.box(i * 0.3, 0.091, z, 0.075, 0.012, 0.075, '#ffe18a');
  }
  for (let i = 0; i < flightSteps; i++) {
    const y = (flyoverHeight * (i + 1)) / flightSteps,
      d = flightRun / flightSteps,
      z = (i + 0.5) * d;
    const bottom = i >= 30 ? y - 0.46 : 0;
    m.box(0, bottom, z, 2.87, y - 0.12 - bottom, d, red);
    m.box(0, y - 0.12, z, 3.12, 0.12, d + 0.004, white, '#8e8379');
    for (const s of signs) {
      m.box(1.48 * s, y, z, 0.057, 1.09, 0.058, yellow);
      m.box(1.48 * s, y, z, 0.125, 0.3, d, yellow);
    }
  }
  for (const s of signs) {
    const x = s * 1.48;
    m.branch([x, 1.13, 0], [x, flyoverHeight + 1.13, flightRun], 0.076, 0.076, yellow);
    m.branch([x, -0.13, 0], [x, flyoverHeight - 0.13, flightRun], 0.17, 0.17, white);
  }
  return m.vertices();
}
export function flyover() {
  const m = villageMesh(true),
    h = flyoverHeight;
  turn(
    m,
    0,
    0,
    0,
    2.65,
    [
      [0.37, 2.65, red],
      [0.11, 2.84, white],
      [0.02, 2.6, '#73824a'],
      [0, 0.97, '#73824a'],
      [2.66, 0.97, red],
      [0.94, 1.73, red],
      [0.75, 3.33, red],
      [0.39, 3.43, white],
      [0.13, 3.43, steel],
    ],
    24,
  );
  for (let i = 0; i < 11; i++) m.crown(Math.cos(i * 2.28) * 2, 0.72, Math.sin(i * 2.28) * 2, 0.47, '#718645');
  // The perimeter runs around the Y. Only the outside edges have rails.
  // Each unguarded edge meets the entire width of a stair head.
  function edge(ax: number, az: number, bx: number, bz: number, open = false) {
    const a: V = [ax, h, az],
      b: V = [bx, h, bz],
      c: V = [bx, h - 0.46, bz],
      d: V = [ax, h - 0.46, az];
    const upward = az * bx > ax * bz;
    m.tri([0, h, 0], upward ? a : b, upward ? b : a, '#cdbda6');
    m.tri([0, h - 0.46, 0], upward ? c : d, upward ? d : c, steel);
    m.quad(a, d, c, b, steel);
    if (open) return;
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.38);
    for (let i = 0; i <= n; i++)
      m.box(ax + ((bx - ax) * i) / n, h, az + ((bz - az) * i) / n, 0.065, 1.07, 0.065, steel);
    for (const y of [0.18, 1.06]) m.branch([ax, h + y, az], [bx, h + y, bz], 0.069, 0.069, yellow);
  }
  for (const s of signs) {
    edge(9.6, 1.6 * s, 6.4, 1.6 * s, true);
    edge(6.4, 1.6 * s, 0.6, 1.6 * s);
    edge(0.6, 1.6 * s, -6.4, 9.6 * s);
    edge(-6.4, 9.6 * s, -9.6, 9.6 * s, true);
    edge(-9.6, 9.6 * s, -9.6, 6.4 * s, true);
    edge(-9.6, 6.4 * s, -2.2, 0);
  }
  edge(9.6, -1.6, 9.6, 1.6);
  m.box(3.2, h - 0.75, -1.63, 6.26, 0.96, 0.14, '#14827d');
  m.box(3.2, h - 0.77, -1.63, 6.27, 0.06, 0.19, yellow);
  return m.vertices();
}
export function flyoverSigns() {
  const m = villageMesh(true);
  label(m, 'जमल', 0, 0.46, 0, 0.43, white);
  letters(m, 'JAMAL', 0.07, 0, 0.29, white);

  return m.vertices();
}
export function forkGarden() {
  const m = villageMesh(true);
  for (const [y, h, c] of [
    [0, 0.44, '#974330'],
    [0.44, 0.12, '#e9d1a9'],
    [0.56, 0.05, '#778648'],
  ] as const) {
    const a: V = [0, y + h, 0],
      b: V = [-fork.length, y + h, fork.half],
      d: V = [-fork.length, y + h, -fork.half];
    m.tri(a, b, d, c);
    for (const [p, q] of [
      [a, b],
      [b, d],
      [d, a],
    ])
      m.quad(p, q, [q[0], y, q[2]], [p[0], y, p[2]], c);
  }
  for (const [x, z] of [
    [-4, 0],
    [-6.5, 1],
    [-9, 2.2],
    [-12, -3],
    [-12.6, 3],
    [-8, -1.6],
  ]) {
    m.branch([x, 0.56, z], [x, 1.72, z], 0.115, 0.085, '#563923');
    for (let i = 0; i < 4; i++) m.crown(x, 1.51 + i * 0.43, z, 0.88 - i * 0.147, '#396336');
  }
  return m.vertices();
}
