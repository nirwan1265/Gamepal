// Decorations: paths, flowers, a chautari, a swing and the rest of the village touches.
import type { DecorId } from './buildings';
import { at, bush, darkStone, darkWood, gold, hip, hoop, paleWood, stone, straw, turned, villageMesh, wood, type V, type VillageMesh } from './shapes';

const PI = Math.PI;
const flags = ['#2a62b8', '#ffffff', '#d2333a', '#2f9b5c', '#ffc526'];
const water = '#4db7e0';
const models: Record<DecorId, (m: VillageMesh) => void> = {
  path(m) {
    m.box(0, -0.02, 0, 1.15, 0.035, 1.15, '#c2a06a');
    for (const [x, z, w, d, c] of [[-0.29, -0.29, 0.5, 0.48, 0], [0.28, -0.3, 0.52, 0.44, 1], [-0.27, 0.26, 0.46, 0.54, 2], [0.3, 0.26, 0.48, 0.56, 0]] as const)
      m.box(x, 0.01, z, w, 0.035, d, darkStone, ['#b5ad9e', '#a8a091', '#c2baab'][c]);
  },
  flowers(m) {
    m.box(0, 0, 0, 1, 0.1, 1, darkStone, '#7a4c2a');
    for (let i = 0; i < 16; i++) {
      const x = -0.36 + (i % 4) * 0.24,
        z = -0.36 + Math.floor(i / 4) * 0.24;
      m.crown(x, 0.18, z, 0.12, i % 2 ? '#4f9430' : '#6cb33f');
      m.crown(x, 0.32 + 0.05 * (i % 3), z, 0.085, ['#ff9a1e', '#ffc02e', '#ff5d78', '#ffffff'][(i + Math.floor(i / 4)) % 4]);
    }
  },
  haystack(m) {
    m.branch([0, 0, 0], [0, 2.1, 0], 0.05, 0.04, darkWood);
    turned(m, 0, 0, [[0, 0.78], [0.4, 0.9], [0.85, 0.78], [1.3, 0.48], [1.65, 0.18], [1.8, 0.05]], (i, k) => [straw, '#d6aa4b', gold][(i + k) % 3], 14);
    for (let i = 0; i < 10; i++) m.crown(0.86 * Math.sin(i * 0.63), 0.06, 0.86 * Math.cos(i * 0.63), 0.13, i % 2 ? straw : '#d6aa4b');
    m.branch([0.85, 0, 0.55], [0.5, 1.15, 0.35], 0.03, 0.025, wood);
  },
  scarecrow(m) {
    m.branch([0, 0, 0], [0, 1.5, 0], 0.05, 0.05, wood);
    m.branch([-0.55, 1.08, 0], [0.55, 1.08, 0], 0.04, 0.04, wood);
    m.box(0, 0.62, 0, 0.46, 0.58, 0.24, '#d2333a');
    for (const s of [-1, 1]) {
      m.branch([s * 0.2, 1.1, 0], [s * 0.48, 1.06, 0], 0.1, 0.085, '#d2333a');
      for (let i = 0; i < 4; i++) m.branch([s * 0.5, 1.06, 0], [s * 0.64, 0.96 + i * 0.06, (i - 1.5) * 0.05], 0.014, 0.008, straw);
      m.crown(s * 0.07, 1.46, 0.16, 0.026, darkWood);
    }
    m.box(0, 0.8, 0.125, 0.16, 0.16, 0.02, '#2a62b8');
    m.crown(0, 1.42, 0, 0.19, '#e8d3a0');
    // A Dhaka topi, of course.
    turned(m, 0, 0, [[1.52, 0.2], [1.64, 0.18], [1.76, 0.08], [1.77, 0.01]], (i) => ['#d2333a', '#1f2430', '#f3e3c0', '#e8762e'][i % 4], 12);
    for (let i = 0; i < 5; i++) m.crown(-0.06 + i * 0.03, 1.37 - 0.015 * Math.sin((i * PI) / 4), 0.18, 0.01, darkWood);
    for (let i = 0; i < 6; i++) m.branch([0, 0.64, 0], [0.2 * Math.sin(i), 0.36, 0.14 * Math.cos(i)], 0.035, 0.01, straw);
  },
  bench(m) {
    for (const s of [-1, 1]) m.box(s * 0.72, 0, 0, 0.12, 0.42, 0.42, darkStone);
    for (let i = 0; i < 3; i++) m.box(0, 0.42, -0.14 + i * 0.15, 1.8, 0.06, 0.13, wood, paleWood);
    for (const s of [-1, 1]) m.box(s * 0.72, 0.42, -0.24, 0.09, 0.5, 0.07, darkWood);
    for (let i = 0; i < 2; i++) m.box(0, 0.6 + i * 0.18, -0.21, 1.8, 0.12, 0.05, paleWood);
  },
  lamp(m) {
    turned(m, 0, 0, [[0, 0.2], [0.14, 0.16]], darkStone, 10);
    m.branch([0, 0.1, 0], [0, 2.6, 0], 0.055, 0.04, '#3f5a66');
    m.branch([0, 2.5, 0], [0, 2.72, 0.42], 0.03, 0.025, '#3f5a66');
    m.box(0, 2.62, 0.5, 0.22, 0.07, 0.36, '#3f5a66', '#5d7a86');
    m.box(0, 2.58, 0.5, 0.18, 0.05, 0.3, '#fff4bf');
    m.quad([-0.36, 2.74, 0.12], [0.36, 2.74, 0.12], [0.36, 3, -0.3], [-0.36, 3, -0.3], '#27406e');
    bush(m, 0.25, 0.25, 0.13, '#ffd23c');
  },
  tulsi(m) {
    m.box(0, 0, 0, 0.85, 0.16, 0.85, darkStone, stone);
    m.box(0, 0.16, 0, 0.62, 0.14, 0.62, '#a9492f');
    m.box(0, 0.3, 0, 0.42, 0.45, 0.42, '#c8693c');
    m.box(0, 0.4, 0.215, 0.18, 0.24, 0.02, '#3a221a');
    m.crown(0, 0.46, 0.24, 0.035, '#ffb52e');
    m.box(0, 0.75, 0, 0.62, 0.1, 0.62, '#a9492f');
    m.box(0, 0.85, 0, 0.5, 0.1, 0.5, '#7a4c2a');
    for (let i = 0; i < 14; i++) m.crown(0.17 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 14), 1 + 0.05 * (i % 5), 0.17 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 14), 0.1, i % 3 ? '#4f9430' : '#6cb33f');
    for (let i = 0; i < 8; i++) m.crown(0.33 * Math.sin(i * 0.785), 0.88, 0.33 * Math.cos(i * 0.785), 0.045, i % 2 ? '#ff9a1e' : '#ffc02e');
  },
  flags(m) {
    for (const s of [-1, 1]) {
      m.branch([s * 2.05, 0, 0], [s * 2.05, 2.7, 0], 0.055, 0.04, darkWood);
      for (let i = 0; i < 4; i++) m.crown(s * 2.05 + 0.16 * Math.sin(i * 1.6), 0.08, 0.16 * Math.cos(i * 1.6), 0.13, stone);
    }
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 14; i++) {
        const p = (k: number, drop = 0): V => [-2.05 + k * 0.293, 2.62 - row * 0.5 - 0.42 * Math.sin((k * PI) / 14) - drop, 0.05 * Math.sin(k)];
        m.branch(p(i), p(i + 1), 0.01, 0.01, darkWood);
        m.quad(p(i + 0.1, 0.33), p(i + 0.88, 0.33), p(i + 0.88), p(i + 0.1), flags[(i + row) % 5]);
      }
  },
  dhara(m) {
    m.box(0, 0, 0.1, 3.2, 0.1, 2, darkStone, stone);
    m.box(0, 0.1, -0.7, 3, 1.05, 0.36, '#8d8576');
    for (let y = 0; y < 3; y++) for (let i = 0; i < 7; i++) m.box(-1.27 + i * 0.425, 0.13 + y * 0.33, -0.51, 0.38, 0.28, 0.03, ['#a9a294', '#978f80', '#b5ae9f'][(i * 2 + y) % 3]);
    m.box(0, 1.15, -0.7, 3.15, 0.12, 0.48, stone);
    hip(m, 0, 1.27, -0.7, 0.8, 0.5, 0.36, ['#8d8576', '#a9a294']);
    // Three carved spouts and the water falling from them.
    for (const x of [-0.9, 0, 0.9]) {
      m.branch([x, 0.72, -0.5], [x, 0.7, -0.16], 0.1, 0.075, '#c9973a');
      m.crown(x, 0.76, -0.16, 0.09, '#c9973a');
      m.branch([x, 0.66, -0.12], [x, 0.16, 0.05], 0.035, 0.055, '#a8e0f5');
      m.crown(x, 0.18, 0.06, 0.12, '#dff6ff');
    }
    m.box(0, 0.08, 0.2, 2.7, 0.06, 0.8, darkStone, water);
    for (const s of [-1, 1]) m.box(s * 1.42, 0.1, 0.2, 0.14, 0.14, 0.95, stone);
    m.box(0, 0.1, 0.66, 2.98, 0.14, 0.14, stone);
    turned(m, 1.2, 0.95, [[0.1, 0.13], [0.2, 0.2], [0.34, 0.14], [0.44, 0.1], [0.48, 0.14]], '#d99a2c', 10);
  },
  pond(m) {
    for (let i = 0; i < 20; i++) {
      const p = (k: number, r: number): V => [r * Math.cos((k * PI) / 10) * (1 + 0.07 * Math.sin(k * 1.9)), 0.05, r * Math.sin((k * PI) / 10) * (1 + 0.07 * Math.cos(k * 1.3))];
      m.tri([0, 0.05, 0], p((i + 1) % 20, 1.4), p(i, 1.4), i % 2 ? water : '#5cc0e6');
      const [x, , z] = p(i, 1.48);
      m.crown(x, 0.06, z, 0.16 + 0.04 * (i % 3), i % 2 ? stone : darkStone);
    }
    for (const [x, z, flower] of [[-0.5, 0.3, 1], [0.45, -0.35, 1], [0.6, 0.5, 0], [-0.35, -0.6, 0], [0.05, 0.75, 1]]) {
      turned(m, x, z, [[0.065, 0.24], [0.075, 0.03]], '#4f9430', 9);
      if (flower) for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          r = i < 5 ? 0.13 : 0.06;
        m.branch([x, 0.08, z], [x + r * Math.sin(a), 0.2 + (i < 5 ? 0 : 0.06), z + r * Math.cos(a)], 0.045, 0.01, i < 5 ? '#ff8fc0' : '#ffd1e4');
      }
    }
    for (const s of [0, 1, 2, 3]) m.branch([-1.15 + s * 0.09, 0, -0.95], [-1.2 + s * 0.12, 0.75 + 0.1 * (s % 2), -1], 0.02, 0.008, '#5a8a2c');
    m.crown(0.25, 0.1, 0.05, 0.09, '#ff8a1c');
  },
  chautari(m) {
    // A stone platform with steps, round a pipal tree.
    m.box(0, 0, 0, 4.2, 0.36, 4.2, darkStone, stone);
    m.box(0, 0.36, 0, 3.4, 0.36, 3.4, '#978f80', '#b5ae9f');
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) m.box(-1.85 + i * 0.46, 0.05, s * 2.11, 0.4, 0.26, 0.03, i % 2 ? '#a9a294' : '#bdb6a7');
    m.box(0, 0, 2.2, 1.2, 0.18, 0.3, stone);
    m.box(0, 0.72, 0, 1.3, 0.16, 1.3, '#a9492f', '#7a4c2a');
    m.branch([0, 0.7, 0], [0.05, 2.1, 0], 0.36, 0.22, '#7a5a40');
    for (let i = 0; i < 6; i++) m.branch([0, 0.72, 0], [0.55 * Math.sin(i * 1.05), 0.76, 0.55 * Math.cos(i * 1.05)], 0.17, 0.04, '#7a5a40');
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 1.05 * Math.sqrt((i + 1) / 9);
      const p: V = [r * Math.sin(a), 2.75 + 0.35 * Math.cos(i * 1.7), r * Math.cos(a)];
      m.branch([0.03, 1.8, 0], p, 0.12, 0.05, '#7a5a40');
      m.crown(p[0], p[1], p[2], 0.72, ['#4f8a34', '#6aa63f', '#3f7a2c'][i % 3]);
    }
    m.crown(0, 3.45, 0, 0.75, '#7fb83f');
    m.branch([0.02, 1.3, 0], [0.03, 1.36, 0], 0.3, 0.3, '#d2333a');
    m.branch([0.03, 1.42, 0], [0.03, 1.47, 0], 0.29, 0.29, '#ffc02e');
    m.crown(0.75, 0.98, 0.95, 0.16, '#e0621c');
    m.crown(0.75, 1.16, 0.95, 0.1, '#e0621c');
  },
  swing(m) {
    // Four bamboo poles tied at the top, with a rope swing: up every Dashain.
    for (const s of [-1, 1]) for (const z of [-1, 1]) {
      m.branch([s * 1.75, 0, z * 1.25], [s * 0.08, 3.9, 0], 0.075, 0.05, '#7fa03c');
      m.branch([s * 0.08, 3.9, 0], [-s * 0.4, 4.6, -z * 0.3], 0.05, 0.012, '#9cba4a');
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        m.branch([s * (1.75 - 1.67 * t), 3.9 * t, z * 1.25 * (1 - t)], [s * (1.75 - 1.67 * t) * 0.99, 3.9 * t + 0.05, z * 1.25 * (1 - t)], 0.085, 0.085, '#5f7a2c');
      }
    }
    m.branch([-0.25, 3.82, 0], [0.25, 3.82, 0], 0.14, 0.14, '#d9b27a');
    for (const s of [-1, 1]) m.branch([s * 0.12, 3.8, 0], [s * 0.32, 0.75, 0.35], 0.022, 0.022, '#e0c894');
    m.box(0, 0.7, 0.35, 0.8, 0.07, 0.28, wood, paleWood);
    for (let i = 0; i < 9; i++) m.quad([-0.6 + i * 0.13, 4.02 + 0.05 * (i % 2), 0.16], [-0.5 + i * 0.13, 4.02 + 0.05 * (i % 2), 0.16], [-0.5 + i * 0.13, 4.26, 0.1], [-0.6 + i * 0.13, 4.26, 0.1], flags[i % 5]);
  },
  stupa(m) {
    m.box(0, 0, 0, 3, 0.2, 3, darkStone, stone);
    m.box(0, 0.2, 0, 2.3, 0.2, 2.3, '#fbf7ec');
    turned(m, 0, 0, [[0.4, 1], [0.7, 0.98], [1.05, 0.8], [1.3, 0.46], [1.36, 0.3]], (i) => (i % 2 ? '#ffffff' : '#f3eee0'), 18);
    for (let i = 0; i < 9; i++) m.crown(0.99 * Math.sin(i * 0.698), 0.62, 0.99 * Math.cos(i * 0.698), 0.07, '#ffb52e');
    m.box(0, 1.34, 0, 0.52, 0.36, 0.52, gold);
    for (const [x, z, yaw] of [[0, 0.265, 0], [0.265, 0, PI / 2], [0, -0.265, PI], [-0.265, 0, -PI / 2]] as const) {
      const q = at(m, x, 1.34, z, yaw);
      for (const s of [-1, 1]) {
        q.box(s * 0.12, 0.19, 0, 0.16, 0.055, 0.01, '#ffffff');
        q.box(s * 0.12, 0.19, 0.004, 0.05, 0.055, 0.01, '#2a62b8');
        q.box(s * 0.12, 0.25, 0.002, 0.18, 0.02, 0.01, darkWood);
      }
      q.box(0, 0.08, 0.002, 0.03, 0.1, 0.01, '#d2333a');
    }
    m.box(0, 1.7, 0, 0.66, 0.06, 0.66, '#c9973a');
    for (let k = 0; k < 7; k++) turned(m, 0, 0, [[1.76 + k * 0.1, 0.24 - k * 0.028], [1.85 + k * 0.1, 0.24 - k * 0.028]], k % 2 ? gold : '#e0a52e', 10);
    turned(m, 0, 0, [[2.46, 0.2], [2.5, 0.2], [2.56, 0.04], [2.8, 0]], gold, 10);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
      for (let i = 0; i < 7; i++) {
        const p = (k: number, d = 0): V => [sx * 0.2 * k, 2.45 - 0.32 * k - 0.12 * Math.sin((k * PI) / 7) - d, sz * 0.2 * k];
        m.branch(p(i), p(i + 1), 0.008, 0.008, darkWood);
        m.quad(p(i + 0.1, 0.17), p(i + 0.85, 0.17), p(i + 0.85), p(i + 0.1), flags[i % 5]);
      }
    for (let i = 0; i < 5; i++) hoop(at(m, -0.7 + i * 0.35, 0.3, 1.18), 0, 0, 0, 0.09, 0.09, 0.09, '#c9973a', 8);
  },
};
export function decorMesh(kind: DecorId) {
  const m = villageMesh(true);
  models[kind](m);
  return m.vertices();
}
