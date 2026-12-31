// The ground of the farm: soil, lawns, and the grey wild land that is not yours yet.
import { origin, land, plotCorner, plotTiles, tile } from './grid';
import { at, cream, darkWood, gold, turned, villageMesh, wood, type V, type VillageMesh } from './shapes';
import { letters } from '../kathmandu/shops';

const tau = Math.PI * 2;
const jitter = (i: number) => Math.abs(Math.sin(818.33 * i) * 425.31) % 1;
const span = plotTiles * tile;

/** A two-tile bed with four furrows. Watered soil is darker. */
export function fieldMesh(wet: boolean) {
  const m = villageMesh(true);
  const [side, top, left, right, end, clod] = wet
    ? ['#4a2816', '#5f3019', '#7d4524', '#6a391d', '#4f2a17', '#8f5530']
    : ['#6f3f23', '#955030', '#bf7040', '#a95c33', '#7a4425', '#d8955a'];
  const pt = (i: number, t: number): V => {
    const a = ((i + 0.5) * tau) / 16;
    const round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.3;
    return [round(Math.cos(a)) * (1.12 - 0.06 * t), 0.003 + 0.095 * t, round(Math.sin(a)) * (1.1 - 0.06 * t)];
  };
  for (let i = 0; i < 16; i++) {
    m.quad(pt(i, 0), pt(i, 1), pt(i + 1, 1), pt(i + 1, 0), side);
    m.tri(pt(i + 1, 1), pt(i, 1), [0, 0.098, 0], top);
  }
  for (let i = 0; i < 4; i++) {
    const u = -0.75 + i * 0.5;
    for (const s of [-1, 1]) {
      const a = u + s * 0.23;
      m.quad([a, 0.1, -0.9], [a, 0.1, 0.9], [u, 0.158, 0.9], [u, 0.158, -0.9], s < 0 ? left : right);
      m.tri([u, 0.158, 0.9], [a, 0.1, 0.9], [u, 0.1, 1], end);
      m.tri([u, 0.158, -0.9], [a, 0.1, -0.9], [u, 0.1, -1], end);
    }
  }
  for (let i = 0; i < 14; i++) {
    const [x, z] = [-0.95 + jitter(i + 21) * 1.9, -0.95 + jitter(i + 31) * 1.9];
    m.tri([x, 0.15, z], [x + 0.07, 0.155, z - 0.02], [x + 0.04, 0.185, z + 0.07], clod);
  }
  return m.vertices();
}

/** One square of your own land: mown grass with a soft check, which shows the tiles in twos. */
export function lawnMesh() {
  const m = villageMesh(true);
  const n = plotTiles / 2,
    w = tile * 2;
  for (let i = 0; i < n * n; i++) {
    const [x, z] = [(i % n) * w - span / 2, Math.floor(i / n) * w - span / 2];
    m.quad([x, 0.012, z + w], [x + w, 0.012, z + w], [x + w, 0.012, z], [x, 0.012, z], ((i % n) + Math.floor(i / n)) % 2 ? '#8dbf3f' : '#96c848');
  }
  return m.vertices();
}

/** Wild land: grey ground with weeds, stumps, rocks and bare trees. There are three kinds. */
export function wildMesh(kind: number) {
  const m = villageMesh(true);
  const h = span / 2;
  const grey = ['#8d918a', '#888c85', '#92958e', '#83877f'];
  const n = 8,
    w = span / n;
  for (let i = 0; i < n * n; i++) {
    const [x, z] = [(i % n) * w - h, Math.floor(i / n) * w - h];
    m.quad([x, 0.014, z + w], [x + w, 0.014, z + w], [x + w, 0.014, z], [x, 0.014, z], grey[Math.floor(jitter(i * 3 + kind * 71) * 4)]);
  }
  const spot = (i: number): [number, number] => [(jitter(i + kind * 97) - 0.5) * (span - 1.4), (jitter(i * 7 + 13 + kind * 41) - 0.5) * (span - 1.4)];
  // Keep the middle clear for the sign.
  const free = ([x, z]: [number, number]) => Math.hypot(x, z - 0.4) > 1.7;
  for (let i = 0; i < 90; i++) {
    const p = spot(i + 5);
    if (!free(p)) continue;
    for (let k = 0; k < 4; k++) m.tri([p[0] - 0.07, 0, p[1]], [p[0] + 0.07, 0, p[1]], [p[0] + 0.3 * Math.sin(k * 3.7), 0.24 + 0.3 * jitter(i + k), p[1] + 0.2 * Math.cos(k * 3.7)], k % 2 ? '#6f7a68' : '#a3aa92');
  }
  for (let i = 0; i < 9; i++) {
    const p = spot(i + 200);
    if (!free(p)) continue;
    const r = 0.22 + 0.26 * jitter(i + kind);
    m.crown(p[0], r * 0.4, p[1], r, i % 2 ? '#a3a19c' : '#8b8984');
    m.crown(p[0] + r, r * 0.25, p[1] + 0.1, r * 0.55, '#96948f');
  }
  for (let i = 0; i < 4; i++) {
    const p = spot(i + 330);
    if (!free(p)) continue;
    // A stump with its rings showing.
    turned(m, p[0], p[1], [[0, 0.34], [0.1, 0.25], [0.36, 0.23]], '#76695f', 9);
    turned(m, p[0], p[1], [[0.362, 0.19], [0.366, 0.04]], '#b3a696', 9);
  }
  for (let i = 0; i < 7; i++) {
    const p = spot(i + 460);
    if (!free(p)) continue;
    if (i % 3 === kind) bare(at(m, p[0], 0, p[1], i, 0.9));
    else {
      const s = 0.8 + 0.4 * jitter(i + 3);
      m.branch([p[0], 0, p[1]], [p[0], 1.2 * s, p[1]], 0.15 * s, 0.09 * s, '#6f665e');
      for (let k = 0; k < 5; k++) m.crown(p[0] + 0.5 * s * Math.cos(k * 1.3), (1.4 + 0.2 * (k % 3)) * s, p[1] + 0.5 * s * Math.sin(k * 1.3), 0.52 * s, ['#7d8776', '#6e7969', '#8b9482'][k % 3]);
      m.crown(p[0], 1.95 * s, p[1], 0.5 * s, '#8b9482');
    }
  }
  return m.vertices();
}
function bare(m: VillageMesh) {
  m.branch([0, 0, 0], [0.05, 1.3, 0], 0.16, 0.08, '#6f665e');
  for (let k = 0; k < 6; k++) {
    const a = k * 2.3,
      tip: V = [0.6 * Math.cos(a), 1.7 + 0.12 * k, 0.6 * Math.sin(a)];
    m.branch([0.03, 0.9 + k * 0.07, 0], tip, 0.05, 0.02, '#7d736a');
    m.branch(tip, [tip[0] * 1.35, tip[1] + 0.3, tip[2] * 1.2], 0.02, 0.006, '#7d736a');
  }
}
/** The sign on wild land: the level it needs, or that it can be bought now. */
export function landSign(plot: number, open: boolean) {
  const m = villageMesh(true);
  const { level, cost } = land[plot];
  for (const x of [-0.72, 0.72]) m.box(x, 0, 0, 0.13, 1.75, 0.13, wood);
  m.box(0, 0.72, 0.04, 2.1, 1.02, 0.12, open ? '#2f7f42' : '#5d5a56', open ? '#3a9450' : '#6f6b66');
  m.box(0, 1.72, 0.04, 2.2, 0.1, 0.18, open ? gold : '#8b867f');
  m.box(0, 0.66, 0.04, 2.2, 0.08, 0.18, open ? gold : '#8b867f');
  if (open) {
    letters(m, 'BUY LAND', 1.38, 0.11, 0.24, cream);
    letters(m, String(cost), 0.9, 0.11, 0.36, gold);
  } else {
    letters(m, 'LEVEL', 1.38, 0.11, 0.26, cream);
    letters(m, String(level), 0.83, 0.11, 0.5, gold);
    // A padlock on top.
    m.box(0, 1.8, 0.04, 0.42, 0.34, 0.2, '#d6a62f', '#f0c24a');
    for (const s of [-1, 1]) m.box(s * 0.12, 2.12, 0.04, 0.06, 0.16, 0.08, '#c9c5bd');
    m.box(0, 2.26, 0.04, 0.3, 0.06, 0.08, '#c9c5bd');
    m.crown(0, 1.98, 0.15, 0.05, darkWood);
  }
  for (const x of [-0.72, 0.72]) for (let i = 0; i < 3; i++) m.crown(x + 0.14 * Math.cos(i * 2.1), 0.06, 0.14 * Math.sin(i * 2.1), 0.1, i % 2 ? '#a3a19c' : '#8b8984');
  return m.vertices();
}
export const plotMiddle = (plot: number) => {
  const c = plotCorner(plot);
  return { x: origin.x + (c.x + plotTiles / 2) * tile, z: origin.z + (c.z + plotTiles / 2) * tile };
};

// ---------------------------------------------------------------------------
/** Placing a thing: its tiles filled green or red, inside a white line. */
export function markMesh(w: number, d: number, color: string) {
  const m = villageMesh(true);
  const [x, z] = [(w * tile) / 2, (d * tile) / 2];
  m.quad([-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z], color);
  return m.vertices();
}
export function outlineMesh(w: number, d: number, color = '#ffffff') {
  const m = villageMesh(true);
  const [x, z] = [(w * tile) / 2, (d * tile) / 2];
  for (const s of [-1, 1]) {
    m.box(0, 0, s * z, 2 * x + 0.1, 0.07, 0.1, color);
    m.box(s * x, 0, 0, 0.1, 0.07, 2 * z, color);
  }
  return m.vertices();
}
/** Many copies of small models in one, each moved to its place. */
export function gathered(parts: { mesh: Float32Array; x: number; y?: number; z: number }[]) {
  const all = new Float32Array(parts.reduce((n, p) => n + p.mesh.length, 0));
  let k = 0;
  for (const { mesh, x, y = 0, z } of parts) {
    all.set(mesh, k);
    for (let i = k; i < k + mesh.length; i += 11) {
      all[i] += x;
      all[i + 1] += y;
      all[i + 2] += z;
    }
    k += mesh.length;
  }
  return all;
}
