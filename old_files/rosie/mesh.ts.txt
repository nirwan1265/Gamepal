import { ceiling, fixture } from './ceiling';
import { villageMesh, type VillageMesh } from '../lounge/mesh';
import { letters } from '../kathmandu/shops';
import { rack, ink } from '../games/cue/frame';
import { tables, players, lanes, type Table } from './room';

const wood = '#63311e',
  leather = '#351c1b',
  iron = '#16151b',
  oak = '#b96c35',
  gold = '#e1a759',
  lamp = '#fff4bf',
  amber = '#ffbe54',
  green = '#07513e';
function pendant(m: VillageMesh, x: number, z: number, bottom: number) {
  const y = bottom;
  if (z < -29) m.branch([x, y + 0.42, z], [x, 4.61, z], 0.021, 0.021, gold);
  m.branch([x, y + 0.3, z], [x, y + 0.56, z], 0.087, 0.06, gold);
  const rim = (i: number): [number, number, number] => {
    const a = (i * Math.PI) / 24,
      r = i % 2 ? 0.353 : 0.378;
    return [x + r * Math.cos(a), y, z + r * Math.sin(a)];
  };
  for (let i = 0; i < 48; i++) {
    const a = rim(i),
      b = rim(i + 1);
    m.tri(a, [x, y + 0.475, z], b, i % 2 ? '#b1102a' : '#7b0a20');
    m.tri([x, y - 0.024, z], a, b, lamp);
  }
  m.branch([x, y, z], [x, y + 0.022, z], 0.378, 0.366, gold);
}
function billiard(m: VillageMesh, t: Table) {
  const { x, z, half: w, game } = t,
    d = w * 0.53;
  m.box(x, 0.49, z, w * 2, 0.29, 2 * d, wood, green);
  m.box(x, 0.52, z, w * 2 + 0.02, 0.023, 2 * d + 0.02, gold);
  m.box(x, 0.755, z, w * 2 + 0.07, 0.042, 2 * d + 0.07, leather, green);
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      const u = x + s * (w - 0.26),
        v = z + j * (d - 0.24);
      m.branch([u, 0.015, v], [u, 0.15, v], 0.14, 0.089, leather);
      m.branch([u, 0.15, v], [u, 0.51, v], 0.089, 0.174, wood);
      m.branch([u, 0.15, v], [u, 0.19, v], 0.115, 0.115, gold);
      m.box(x + s * (w * 0.5 - 0.025), 0.795, z + j * (d - 0.05), w - 0.17, 0.081, 0.145, wood, oak);
      m.box(x + s * (w * 0.5 - 0.025), 0.795, z + j * (d - 0.145), w - 0.24, 0.067, 0.052, green);
      for (let i = 1; i < 4; i++)
        m.box(x + (s * w * i) / 4, 0.88, z + j * (d - 0.035), 0.026, 0.006, 0.026, lamp);
    }
    m.box(x + s * (w - 0.051), 0.795, z, 0.145, 0.081, d * 2 - 0.29, wood, oak);
    for (let j = -1; j <= 1; j++) {
      const a = x + j * (w - 0.07),
        b = z + s * (d - 0.061);
      m.branch([a, 0.57, b], [a, 0.822, b], 0.055, 0.095, iron);
      m.crown(a, 0.808, b, 0.092, '#100e12');
    }
    m.box(x + s * w, 0.59, z, 0.054, 0.155, 0.49, iron);
  }
  // Inlaid, numbered plaques face the entry aisle.
  m.box(x, 0.555, z + d + 0.018, 0.99, 0.19, 0.048, iron);
  letters(m, game.toUpperCase() + ' ' + t.number, 0.597, z + d + 0.046, 0.098, lamp, x);
  for (const b of rack(game).balls) {
    if (!b.id && players.some((q) => q.t === t)) continue;
    const u = x + (b.x / 500 - 1) * (w - 0.19),
      v = z + (b.y / 250 - 1) * (d - 0.16);
    const r = game === 'pool' ? 0.036 : 0.031;
    m.crown(u, 0.797 + r * 0.76, v, r, ink(game, b.id));
    m.crown(u - 0.01, 0.797 + r * 1.43, v + 0.004, 0.007, lamp);
  }
  fixture(m, x, z, w * 0.64);
  for (const j of [-1, 0, 1]) pendant(m, x + j * w * 0.64, z, 2.39);
}
export function hall() {
  const m = villageMesh(true);
  for (let i = -11; i <= 11; i++)
    for (let j = -32; j < 2; j++) {
      m.quad([i - 0.5, 0, j + 1], [i + 0.5, 0, j + 1], [i + 0.5, 0, j], [i - 0.5, 0, j], wood);
    }
  ceiling(m);
  m.box(0, 0, -32, 23, 4.65, 0.21, '#262127');
  m.box(0, 2.66, 2, 23, 2, 0.21, '#262127');
  for (const side of [-1, 1]) m.box(6.5 * side, 0, 2, 10, 2.66, 0.21, '#262127');
  // A short view across the pavement beyond the threshold.
  m.box(0, -0.09, 5.6, 13, 0.1, 7.5, '#8a7b75', '#b3a498');
  m.box(0, 0, 9, 21, 6, 0.15, '#a5c9e2');
  m.box(0, 0, 8.85, 21, 1.36, 0.17, '#387a8c');
  for (let i = -6; i <= 6; i++) {
    m.box(i * 1.56, 0, 6, 0.095, 1.15, 0.1, iron);
    m.box(i * 1.56, 1.1, 6, 0.121, 0.1, 0.12, lamp);
    m.box(i * 1.65, 0.91, 8.64, 1.5, 1.2 + 0.45 * Math.sin(i * 5), 0.22, '#8293ac');
    m.crown(i * 1.65, 1.27, 8.28, 0.72, '#307355');
  }
  for (const y of [0.21, 0.63, 1.02]) m.box(0, y, 6, 20, 0.056, 0.05, '#f1e6d3');
  for (const side of [-1, 1]) {
    m.box(1.58 * side, 0, 2.34, 0.21, 3, 1.89, wood);
    m.box(side * 2.62, 0, 5, 0.16, 2.46, 0.16, iron);
    m.crown(side * 2.62, 2.5, 5, 0.26, lamp);
  }
  for (const s of [-1, 1]) {
    m.box(11.44 * s, 0, -15, 0.2, 4.68, 34, '#28252b');
    m.box(11.3 * s, 0, -15, 0.15, 1.23, 34, leather);
    m.box(11.3 * s, 1.17, -15, 0.23, 0.05, 34, gold);
    m.box(11.19 * s, 4.15, -15, 0.65, 0.21, 34, iron);
    m.box(11.0 * s, 4.36, -15, 0.1, 0.05, 34, amber);
    for (let i = 0; i <= 5; i++) {
      const z = -1.3 - 5.4 * i;
      if (!lanes.some((l) => Math.abs(l.z - z) < 0.01)) {
        m.box(s * 11.17, 1.72, z, 0.27, 0.88, 0.26, wood);
        m.box(s * 11.0, 1.88, z, 0.18, 0.54, 0.16, lamp);
        for (let j = -2; j <= 2; j++)
          m.branch(
            [s * 11.1, 0.36, z + j * 0.128 + 0.68],
            [s * 11.175, 1.96, z + j * 0.128 + 0.68],
            0.028,
            0.012,
            gold,
          );
      }
      if (i === 5) continue;
      const v = z - 2.7;
      m.box(s * 10.89, 0.1, v, 0.93, 0.35, 3.39, leather);
      m.box(s * 11.17, 0.41, v, 0.35, 0.74, 3.42, '#804331');
      for (let j = -1; j <= 1; j++) {
        m.box(s * 10.79, 0.43, v + j * 1.09, 0.73, 0.16, 1.06, '#a25d39');
        m.box(s * 11.25, 1.63, v + j * 0.94, 0.14, 1.32, 0.81, gold);
        m.box(s * 11.17, 1.68, v + j * 0.94, 0.07, 1.22, 0.72, iron);
        for (let k = 0; k < 4; k++)
          m.box(
            s * 11.121,
            1.74,
            v + j * 0.94 + k * 0.14 - 0.21,
            0.04,
            0.46 + 0.44 * Math.sin(k + i + j),
            0.11,
            k === 1 ? gold : '#784236',
          );
      }
      for (const j of [-1, 1]) m.box(s * 10.78, 0.58, v + j * 1.42, 0.54, 0.42, 0.41, '#da9646');
    }
  }
  for (const t of tables) billiard(m, t);
  // Back bar with reeded timber, brass footrest, stone counter and bottle shelves.
  m.box(0, 0, -30.4, 13, 1.08, 0.8, leather);
  for (let i = -40; i <= 40; i++) m.box(i * 0.16, 0, -29.98, 0.072, 1.07, 0.09, wood);
  m.box(0, 1.08, -30.4, 13.44, 0.14, 1.18, '#796965', '#8a7975');
  m.box(0, 1.035, -29.92, 13, 0.04, 0.054, amber);
  m.branch([-6.5, 0.2, -29.78], [6.5, 0.2, -29.78], 0.047, 0.047, gold);
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.14;
    m.branch([x, 0, -29.31], [x, 0.09, -29.31], 0.25, 0.14, iron);
    m.branch([x, 0.055, -29.31], [x, 0.77, -29.31], 0.061, 0.061, gold);
    m.branch([x, 0.73, -29.31], [x, 0.85, -29.31], 0.235, 0.248, leather);
    m.crown(x, 0.84, -29.31, 0.236, leather);
    if (i % 2 === 0 && i !== 0) pendant(m, x, -30.45, 2.53);
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const y = 1.21 + j * 0.63;
      m.box(4.42 * s, y, -31.62, 4.65, 0.094, 0.52, oak);
      m.box(4.42 * s, y + 0.12, -31.84, 4.58, 0.18, 0.04, amber);
      for (let k = 0; k < 17; k++) {
        const x = s * (2.38 + k * 0.253),
          h = 0.22 + ((k * j + k * 7 + j) % 5) * 0.03,
          c = [green, wood, '#be6b27', '#653642', '#46747b'][(j + k) % 5];
        m.branch([x, y + 0.1, -31.56], [x, y + h + 0.1, -31.56], 0.084, 0.067, c);
        m.branch([x, y + h + 0.1, -31.56], [x, y + h + 0.25, -31.56], 0.048, 0.028, c);
        m.box(x, y + 0.15, -31.49, 0.092, 0.11, 0.024, gold);
      }
    }
  m.box(0, 1.29, -31.71, 4, 2.11, 0.3, green);
  letters(m, 'ROSIE', 2.15, -31.53, 0.59, lamp);
  letters(m, 'SNOOKER  POOL  DARTS', 1.68, -31.53, 0.166, gold);
  return m.vertices();
}

// The entrance faces down the aisle, opposite the bar. Rotate the whole frame
// so the lettering reads correctly from inside the club.
export function doorway() {
  const m = villageMesh(true);
  for (const side of [-1, 1]) m.box(4.88 * side, 0, 0, 6.8, 1.18, 0.12, leather);
  for (const side of [-1, 1]) m.box(4.88 * side, 1.16, 0, 6.8, 0.048, 0.18, gold);
  for (const side of [-1, 1]) m.box(side * 1.63, 0, 0.16, 0.3, 2.66, 0.23, wood);
  m.box(0, 2.66, 0.11, 3.56, 1.09, 0.18, wood);
  m.box(0, 2.66, 0.21, 3.39, 1, 0.09, gold);
  m.box(0, 2.66, 0.28, 3.28, 0.94, 0.09, green);
  letters(m, 'EXIT', 3.04, 0.34, 0.34, lamp);
  letters(m, 'JAMAL', 2.76, 0.34, 0.135, amber);

  m.box(0, 0, 0.42, 3.18, 0.035, 0.42, gold);
  for (const s of [-1, 1]) {
    m.box(s * 1.55, 0, 0.43, 0.092, 2.71, 0.17, gold);
    for (const v of [2.2, 6.9]) {
      m.box(v * s, 1.7, 0.14, 0.33, 1.02, 0.19, wood);
      m.box(v * s, 1.86, 0.26, 0.2, 0.68, 0.18, lamp);
    }
    for (let i = 0; i < 11; i++) m.box((2.84 + i * 0.34) * s, 1.23, 0.07, 0.038, 2.33, 0.05, wood);
    m.box(4.54 * s, 1.49, 0.12, 2.71, 1.75, 0.1, gold);
    m.box(4.54 * s, 1.54, 0.17, 2.61, 1.65, 0.1, iron);
    letters(m, s === -1 ? 'SNOOKER' : 'POOL', 1.86, 0.24, 0.24, lamp, s * 4.54);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j <= i; j++)
        m.crown(
          s * 4.54 + (j - i * 0.5) * 0.22,
          2.86 - i * 0.19,
          0.23,
          0.104,
          s === -1 ? '#e32e4c' : ['#328de4', gold, '#eeeeff'][j],
        );
    m.box(s * 4.54, 0.04, 0.5, 2.89, 0.44, 0.8, leather, oak);
  }
  return m.vertices();
}
export function doorLeaf(side: number) {
  const m = villageMesh(true),
    x = 0.76 * side;
  m.box(x, 0.03, 0, 1.5, 2.61, 0.085, wood);
  m.box(x, 0.19, 0.05, 1.29, 2.34, 0.04, gold);
  m.box(x, 0.23, 0.08, 1.21, 2.26, 0.04, '#122a2b');
  for (const y of [0.75, 1.94]) m.box(x, y, 0.105, 1.22, 0.035, 0.03, gold);
  for (const dx of [-0.34, 0, 0.34]) m.box(x + dx, 1.97, 0.105, 0.026, 0.52, 0.03, gold);
  m.branch([side * 0.24, 0.89, 0.2], [side * 0.24, 1.62, 0.2], 0.033, 0.033, gold);
  for (const y of [0.91, 1.6]) m.box(side * 0.24, y, 0.15, 0.06, 0.052, 0.145, gold);
  return m.vertices();
}
export function roomProps() {
  const cue = villageMesh(),
    glass = villageMesh(),
    white = villageMesh(),
    red = villageMesh();
  cue.branch([0, 0.108, -0.72], [0, 0.079, -0.3], 0.021, 0.017, wood);
  cue.branch([0, 0.079, -0.3], [0, 0, 0.88], 0.017, 0.009, '#ffe9ac');
  cue.branch([0, 0, 0.88], [0, -0.001, 0.898], 0.009, 0.009, '#52c9d4');
  glass.branch([0, -0.06, 0], [0, 0.07, 0], 0.047, 0.062, '#efa434');
  glass.crown(0, 0.066, 0, 0.058, '#ffe19a');
  glass.branch([0, 0.07, 0], [0.032, 0.14, 0], 0.004, 0.004, '#d33050');
  for (const b of [white, red]) {
    b.crown(0, 0, 0, 0.036, b === white ? lamp : '#f22637');
    b.crown(-0.009, 0.023, 0.006, 0.008, lamp);
  }
  return {
    cue: cue.vertices(),
    glass: glass.vertices(),
    white: white.vertices(),
    red: red.vertices(),
    door: doorway(),
    left: doorLeaf(-1),
    right: doorLeaf(1),
  };
}
export function restingCue() {
  const m = villageMesh(true);
  m.branch([0, 0, 0], [0, 0.75, 0], 0.024, 0.016, wood);
  m.branch([0, 0.75, 0], [0, 1.61, 0], 0.016, 0.008, '#ffe9ac');
  m.branch([0, 1.61, 0], [0, 1.63, 0], 0.008, 0.008, '#52c9d4');
  return m.vertices();
}
