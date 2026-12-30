// The road surface of Kanti Path and everything along its long bend into Jamal: on the
// outer side a gravel pavement, young trees in cages, the parade ground fence and big
// trees; on the inner side compound walls, hospital and college blocks, a red cash
// kiosk and shop rows. Positions use the s, d frame of kantiPath.ts.
import { villageMesh, type V, type VillageMesh } from '../lounge/mesh';
import { armyGateway, craneBlock, paradeDrive, paradeFence } from './armyGate';
import { palm, streetTree } from './kantiKit';
import { aircon, board, shopfront, windows, type Put } from './newRoadStreet';
import { display, houses, merchandise } from './sukraShops';
import {
  armyGate,
  bendCrossings,
  bendLamps,
  bendRails,
  bendTo,
  frame,
  gateRoad,
  kanti,
  kantiCrossings,
  kerbLeft,
  kerbRight,
  pathEnd,
  treeGuards,
  wallLeft,
  wallRight,
} from './kantiPath';

export const asphalt = '#6f6d6c';
const paint = '#f1efe6',
  paving = '#c8baa5',
  gravel = '#cdb394',
  redLane = '#b8685b';
const signs = [-1, 1];

// ---------------------------------------------------------------------------
// Road surface, drawn in stretches so each one culls and shares edges with the next.
const at = (s: number, d: number, y: number): V => {
  const p = frame(s, d);
  return [p.x, y, p.z];
};
function strip(m: VillageMesh, a: number, b: number, d0: (s: number) => number, d1: (s: number) => number, y: number, c: string, across = 1) {
  const n = Math.max(1, Math.round((b - a) / 4));
  for (let i = 0; i < n; i++) {
    const s = a + ((b - a) * i) / n,
      e = a + ((b - a) * (i + 1)) / n;
    for (let j = 0; j < across; j++) {
      const mix = (q: number, k: number) => d0(q) + ((d1(q) - d0(q)) * k) / across;
      m.quad(at(s, mix(s, j), y), at(s, mix(s, j + 1), y), at(e, mix(e, j + 1), y), at(e, mix(e, j), y), c);
    }
  }
}
const flat = (v: number) => () => v;
export function pathPaving(from: number, to: number) {
  return () => {
    const m = villageMesh(true);
    const wx = (s: number) => 100 - s; // world x on the straight
    const gate = (s: number) => wx(s) > gateRoad.kerbs[0] && wx(s) < gateRoad.kerbs[1];
    const red = 100 - kanti.redEnd;
    // Carriageway, with the red lane while it lasts.
    const split = Math.max(from, Math.min(to, red));
    if (split > from) {
      strip(m, from, split, flat(-8.5), kerbLeft, 0, asphalt, 4);
      strip(m, from, split, flat(-12), flat(-8.5), 0, redLane);
      for (let s = Math.ceil(from / 3.4) * 3.4; s < split; s += 3.4) strip(m, s, s + 0.07, flat(-11.8), flat(-8.7), 0.006, '#a45a4f');
    }
    if (split < to) strip(m, split, to, (s) => -kerbRight(s), kerbLeft, 0, asphalt, 5);
    // Pavements and black and white kerbs. The gate road opens the left kerb.
    const opening: [number, number] = [100 - gateRoad.kerbs[1], 100 - gateRoad.kerbs[0]];
    const left = opening[0] > from && opening[1] < to ? [[from, opening[0]], [opening[1], to]] : [[from, to]];
    for (const [a, b] of left) strip(m, a, b, kerbLeft, wallLeft, 0.14, paving);
    // The apron in front of the army gate is asphalt, then the pavement is gravel.
    const right: [number, number, string][] = [
      [-1e3, 173, paving],
      [173, 212, '#8b8782'],
      [212, bendTo + 6, gravel],
      [bendTo + 6, 1e3, paving],
    ];
    for (const [a, b, c] of right) {
      const u = Math.max(a, from),
        v = Math.min(b, to);
      if (v > u) strip(m, u, v, (s) => -wallRight(s), (s) => -kerbRight(s), 0.14, c);
    }
    for (let s = from; s < to - 0.01; s++) {
      const c = Math.round(s) % 2 ? '#2f2f33' : '#e9e6df';
      if (!gate(s + 0.5)) {
        const k = kerbLeft(s);
        m.quad(at(s, k, 0), at(s + 1, k, 0), at(s + 1, k, 0.15), at(s, k, 0.15), c);
        m.quad(at(s, k, 0.15), at(s + 1, k, 0.15), at(s + 1, k + 0.2, 0.15), at(s, k + 0.2, 0.15), c);
      }
      const r = -kerbRight(s),
        r1 = -kerbRight(s + 1),
        low = s > 187 && s < 207 ? 0.145 : 0.15; // the kerb is painted yellow across the gate
      const q = low < 0.15 ? '#d9b13c' : c;
      m.quad(at(s, r, 0), at(s + 1, r1, 0), at(s + 1, r1, low), at(s, r, low), q);
      m.quad(at(s, r, low), at(s + 1, r1, low), at(s + 1, r1 - 0.2, low), at(s, r - 0.2, low), q);
    }
    // Slab joints on the town side, set across the pavement.
    for (let s = Math.ceil(from / 1.2) * 1.2; s < to; s += 1.2) {
      if (!gate(s)) strip(m, s, s + 0.04, (q) => kerbLeft(q) + 0.22, wallLeft, 0.143, '#a89a86');
      if (s < 173 || s > bendTo + 6) strip(m, s, s + 0.04, (q) => -wallRight(q), (q) => -kerbRight(q) - 0.22, 0.143, '#a89a86');
    }
    // Lane lines: dashes between lanes each way; solid beside the divider, and a double
    // line down the middle once the divider ends.
    const line = (a: number, b: number, d: (s: number) => number, w: number, c = paint) => {
      const u = Math.max(a, from),
        v = Math.min(b, to);
      if (v > u + 0.05) strip(m, u, v, (s) => d(s) - w / 2, (s) => d(s) + w / 2, 0.008, c);
    };
    const all = [...kantiCrossings.map((x) => 100 - x), ...bendCrossings];
    const nearCrossing = (s: number) => all.some((c) => Math.abs(c - s) < 4.6);
    const ease = (s: number) => Math.max(0, Math.min(1, (s - 178) / 70));
    const inner = (s: number) => 4.8 - 1.4 * ease(s);
    for (let s = Math.ceil(from / 6) * 6; s < to; s += 6) {
      if (nearCrossing(s + 1.4)) continue;
      line(s, s + 2.8, inner, 0.13);
      line(s, s + 2.8, (q) => -inner(q), 0.13);
    }
    const end = 100 - kanti.medianEnd;
    line(-1e3, end, flat(1.42), 0.12);
    line(-1e3, end, flat(-1.42), 0.12);
    line(-1e3, red, flat(-8.38), 0.13);
    line(end + 7, 1e3, flat(0.14), 0.1);
    line(end + 7, 1e3, flat(-0.14), 0.1);
    line(-1e3, 1e3, (s) => kerbLeft(s) - 0.4, 0.1, '#e2bd3a');
    line(red, 1e3, (s) => 0.4 - kerbRight(s), 0.1, '#e2bd3a');
    for (const c of all) {
      if (c < from || c >= to) continue;
      const a = -(c < red ? 8.2 : kerbRight(c) - 0.6),
        b = kerbLeft(c) - 0.6;
      for (let d = a; d < b; d += 1.05) strip(m, c - 2.1, c + 2.1, flat(d), flat(Math.min(b, d + 0.55)), 0.01, paint);
      // Each direction stops on its own side of the road.
      strip(m, c - 3.4, c - 3.1, flat(1.5), flat(b), 0.01, paint);
      strip(m, c + 3.1, c + 3.4, flat(a), flat(-1.5), 0.01, paint);
    }
    return m.vertices();
  };
}

// ---------------------------------------------------------------------------
// The outer side.
/** Lawn beyond the fence, along a stretch of the bend. */
function lawn(from: number, to: number) {
  return () => {
    const m = villageMesh(true);
    for (let k = 0; k < 9; k++) {
      const near = k ? 13.4 + k * 8 : 13.4;
      strip(m, from, to, flat(-near - 8), flat(-near), 0.03, k % 2 ? '#8aa557' : '#7f9b4c');
    }
    return m.vertices();
  };
}
/** A sapling in its green cage. */
function guardedTree(i: number) {
  return () => {
    const m = villageMesh(true);
    m.box(0, 0, 0, 0.95, 0.08, 0.95, '#6b5746');
    m.branch([0, 0, 0], [0.05, 2.3, 0], 0.05, 0.035, '#6a5442');
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + i;
      m.crown(0.5 * Math.cos(a), 2.3 + k * 0.17, 0.5 * Math.sin(a), 0.46 - 0.03 * k, ['#4d7a3b', '#6b9a48', '#3d6b36'][(k + i) % 3]);
    }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      m.box(0.42 * Math.cos(a), 0, 0.42 * Math.sin(a), 0.035, 1.55, 0.035, '#2a6b4b');
    }
    for (const y of [0.3, 0.9, 1.5])
      for (let k = 0; k < 12; k++) {
        const p = (j: number): V => [0.43 * Math.cos((j * Math.PI) / 6), y, 0.43 * Math.sin((j * Math.PI) / 6)];
        m.branch(p(k), p(k + 1), 0.022, 0.022, '#2a6b4b');
      }
    return m.vertices();
  };
}
/** A white street lamp with a solar panel and its control box. Its arm reaches along +z. */
export function solarLamp() {
  const m = villageMesh(true);
  const pole = '#d9dad6';
  m.box(0, 0, 0, 0.5, 0.35, 0.5, '#9a9187');
  m.branch([0, 0.35, 0], [0, 8.1, 0], 0.11, 0.07, pole);
  for (const [y, z0, z1] of [
    [7.3, 0, 1.7],
    [8.0, 0, 2.3],
  ])
    m.branch([0, y, z0], [0, 8.35, z1], 0.045, 0.035, pole);
  m.box(0, 8.28, 2.6, 0.36, 0.12, 0.95, '#53585c');
  m.box(0, 8.24, 2.6, 0.28, 0.05, 0.8, '#fff4c9');
  m.branch([0, 8.0, 0], [0, 8.2, -1.0], 0.035, 0.03, pole);
  m.quad([-0.75, 5.25, 0.5], [0.75, 5.25, 0.5], [0.75, 5.8, -0.4], [-0.75, 5.8, -0.4], '#1f2b45');
  for (let i = -2; i <= 2; i++) m.branch([i * 0.3, 5.27, 0.5], [i * 0.3, 5.82, -0.4], 0.012, 0.012, '#8fa2bd');
  m.box(0, 2.6, 0.12, 0.34, 0.6, 0.2, '#8b8f92');
  for (const y of [1.2, 1.5]) m.box(0, y, 0, 0.25, 0.12, 0.25, y > 1.3 ? '#c8282c' : '#f3efe8');
  return m.vertices();
}

// ---------------------------------------------------------------------------
// The inner side: walls and buildings, all facing +z.
/** 8 m of compound wall: white panels between posts, or brick with a railing on top. */
function compoundWall(kind: number) {
  return () => {
    const m = villageMesh(true);
    const wall = ['#ece4d6', '#b4654c', '#dfc3ac'][kind];
    m.box(0, 0, 0, 8, 1.75, 0.3, wall);
    m.box(0, 0, 0.03, 8, 0.36, 0.34, ['#b7ab9b', '#8d4a38', '#b08f79'][kind]);
    m.box(0, 1.75, 0, 8, 0.12, 0.44, '#cfc4b3');
    for (const x of [-4, 0]) {
      m.box(x, 0, 0, 0.55, 2.55, 0.52, wall);
      m.box(x, 2.55, 0, 0.72, 0.14, 0.7, '#cfc4b3');
    }
    for (const x of [-2, 2]) m.box(x, 0.55, 0.16, 2.9, 0.95, 0.04, ['#e0d5c4', '#a55a43', '#d4b49b'][kind]);
    for (let i = 0; i < 40; i++) {
      const x = -3.9 + i * 0.2;
      m.box(x, 1.87, 0, 0.035, 0.7, 0.035, '#2c3a37');
      m.tri([x - 0.04, 2.57, 0], [x + 0.04, 2.57, 0], [x, 2.7, 0], '#2c3a37');
    }
    m.box(0, 2.35, 0, 8, 0.05, 0.05, '#2c3a37');
    // Torn posters and a creeper keep the bays from looking new.
    const c = ['#d8c36a', '#c96f5a', '#6d9ab8', '#e9e3d3'];
    for (let i = 0; i < 4; i++) m.box(-3.2 + i * 1.75 + 0.3 * Math.sin(i + kind), 0.72 + 0.12 * (i % 2), 0.19, 0.42, 0.58, 0.02, c[(i + kind) % 4]);
    for (let i = 0; i < 12; i++) m.crown(2.6 + 0.9 * Math.sin(i * 2.4), 2.1 + 0.4 * Math.cos(i * 1.7), 0.1, 0.3, i % 3 ? '#4d7a3b' : '#c9578c');
    return m.vertices();
  };
}
/** Six storeys of salmon piers with a glazed centre, behind its forecourt. */
function traumaCentre() {
  const m = villageMesh(true);
  const salmon = '#dd9b78',
    cream = '#efe3cf',
    w = 42,
    top = 22.5;
  m.box(0, 0, -9, w, top, 18, salmon);
  for (let k = 0; k <= 6; k++) m.box(0, k * 3.7 + 0.1, 0.12, w + 0.3, 0.32, 0.5, cream);
  for (const c of [-14.5, 14.5]) {
    windows(m, c, 1.1, 0.05, 4, 6, 1.9, 1.75, 3, 3.7, '#f4ead8', '#3e5866');
    for (let k = 0; k < 6; k++) {
      for (let i = 0; i < 4; i++) if ((i * 3 + k) % 4 === 1) aircon(m, c - 4.5 + i * 3 + 1.45, 0.9 + k * 3.7, 0.1);
      m.box(c, 0.75 + k * 3.7, 0.4, 12.6, 0.12, 0.7, cream);
    }
  }
  for (let i = -3; i <= 3; i++) m.box(i * 7, 0, 0.25, 0.85, top + 0.6, 0.7, i % 2 ? '#c98463' : cream);
  // Glazed stair hall and porch.
  m.box(0, 4.2, 0.35, 12.8, top - 4.2, 0.3, '#5d93ab');
  for (let x = -6.4; x < 6.5; x += 1.6) m.box(x, 4.2, 0.55, 0.09, top - 4.2, 0.12, '#33515f');
  for (let y = 4.2; y < top; y += 1.85) m.box(0, y, 0.55, 12.8, 0.09, 0.12, '#33515f');
  m.box(0, 3.5, 2.6, 13, 0.55, 5.4, cream);
  for (const x of [-5.8, -2, 2, 5.8]) m.branch([x, 0, 4.9], [x, 3.5, 4.9], 0.24, 0.22, cream);
  m.box(0, 0.1, 0.55, 9, 3.1, 0.1, '#33424d');
  board(m, 'TRAUMA CENTRE', 0, 4.1, 5.32, 12.6, '#1f5d8a', '#fff6e4', 0.95);
  m.box(0, top, -9, w + 0.8, 0.5, 18.8, cream);
  for (const s of signs) {
    m.box(s * 15, top + 0.5, -8, 6, 3, 7, salmon);
    m.quad([s * 15 - 3.4, top + 3.5, -4.2], [s * 15 + 3.4, top + 3.5, -4.2], [s * 15 + 3.4, top + 4.8, -8], [s * 15 - 3.4, top + 4.8, -8], '#8d4a3b');
    m.quad([s * 15 + 3.4, top + 3.5, -11.8], [s * 15 - 3.4, top + 3.5, -11.8], [s * 15 - 3.4, top + 4.8, -8], [s * 15 + 3.4, top + 4.8, -8], '#8d4a3b');
  }
  // Ambulances and beds of flowers in the forecourt.
  m.box(0, -0.04, 6, w, 0.08, 12, '#a9a197');
  for (const x of [-15, -10.5]) {
    m.box(x, 0.35, 6.4, 1.9, 1.75, 4.4, '#f6f4ee');
    m.box(x, 1.25, 8.4, 1.75, 0.7, 0.5, '#2f3b44');
    m.box(x, 2.1, 7.4, 1.2, 0.18, 0.3, '#c8282c');
    for (const s of signs) {
      m.box(x + s * 0.96, 0.95, 6.4, 0.03, 0.2, 4.4, '#c8282c');
      for (const z of [5, 7.8]) m.box(x + s * 0.82, 0.02, z, 0.25, 0.62, 0.62, '#1d1d20');
    }
  }
  palm(m, 10, 0, 8, 6, 0.4);
  palm(m, 16, 0, 7, 7, -0.3);
  return m.vertices();
}
/** Four storeys of open corridors with green rails: an old college block. */
function collegeBlock(name: string, wall: string, trim: string) {
  return () => {
    const m = villageMesh(true);
    const w = 38;
    m.box(0, 0, -7.6, w, 15.2, 12, wall);
    for (let k = 0; k < 4; k++) {
      const y = k * 3.8;
      m.box(0, y - 0.05, -0.4, w, 0.24, 2.9, '#d8cfbf');
      for (let i = 0; i <= 10; i++) m.box(-19 + 0.3 + i * 3.74, y, 0.8, 0.42, 3.8, 0.42, i % 5 ? wall : trim);
      for (let i = 0; i < 10; i++) {
        const x = -17 + i * 3.77;
        const door = (i + k) % 3 === 0;
        m.box(x, y + (door ? 0.2 : 1), -1.55, door ? 1.1 : 1.9, door ? 2.35 : 1.55, 0.1, trim);
        m.box(x, y + (door ? 0.3 : 1.1), -1.49, door ? 0.9 : 1.7, door ? 2.15 : 1.35, 0.08, door ? '#4b3226' : '#3e5866');
        if (!door) m.box(x, y + 1.72, -1.42, 1.7, 0.05, 0.04, trim);
      }
      if (k) {
        m.box(0, y + 1.0, 0.85, w, 0.09, 0.1, '#2f6a52');
        for (let i = 0; i < 95; i++) m.box(-18.8 + i * 0.4, y + 0.19, 0.85, 0.04, 0.82, 0.04, '#2f6a52');
      }
      m.box(0, y + 3.2, 1.35, w, 0.08, 1.0, k % 2 ? '#38618f' : '#d8cfbf');
    }
    m.box(0, 15.2, -6.6, w + 0.8, 0.36, 15.6, '#d8cfbf');
    board(m, name, 0, 15.6, 0.6, 17, trim, '#fff6e4', 1.15);
    for (const x of [-12, 9, 13]) {
      m.branch([x, 15.5, -8], [x, 17.8, -8], 0.95, 0.95, '#1f2226');
      m.box(x, 17.8, -8, 1.2, 0.2, 1.2, '#2c3036');
    }
    return m.vertices();
  };
}
/** The red cash kiosk beside a side entrance, with a guard rail and notice board. */
function cashKiosk() {
  const m = villageMesh(true);
  m.box(0, 0, -1, 2.6, 2.7, 2, '#b8262b');
  m.box(0.35, 0.1, 0.03, 1.2, 2.1, 0.08, '#2c3a44');
  m.box(-0.8, 0.9, 0.03, 0.6, 0.9, 0.08, '#e9e3d3');
  board(m, 'ATM', 0, 2.35, 0.12, 2.7, '#d22f2f', '#fff6e4', 0.62);
  m.box(-2.5, 0, -0.5, 1.6, 3.1, 0.9, '#a9cfc4', '#d8e6df');
  m.crown(-2.5, 2.35, 0, 0.32, '#2c4a44');
  for (let i = 0; i < 4; i++) m.box(2.4 + i * 1.15, 0, 0.2, 0.07, 0.95, 0.07, '#dfe2df');
  for (const y of [0.45, 0.9]) m.box(4.1, y, 0.2, 3.5, 0.06, 0.06, '#dfe2df');
  return m.vertices();
}
/** The corner block where the bend meets Jamal, hiding the backs of the market houses. */
function jamalCorner() {
  const m = villageMesh(true);
  const w = 34,
    wall = '#e9dcc4',
    trim = '#9b5a3f';
  m.box(0, 3.5, -7, w, 12, 14, wall);
  m.box(0, 0, -8, w, 3.5, 12, '#4a3f3c');
  const shops = ['MUSIC', 'WATCH HOUSE', 'SPORTS', 'BAGS', 'STATIONERY', 'SHOES', 'ICE CREAM', 'TRAVELS'];
  for (let i = 0; i <= 8; i++) {
    const x = -w / 2 + (i * w) / 8;
    m.box(x, 0, 0.1, 0.55, 15.6, 0.4, i % 2 ? '#d9c9ad' : trim);
  }
  m.box(0, 0, -1, w, 3.4, 2, '#4a3f3c');
  shops.forEach((name, i) => shopfront(m, -w / 2 + (i + 0.5) * (w / 8), w / 8 - 0.5, name, ['#24479a', '#8d2a25', '#2f6a52'][i % 3], '#fff6e4', i + 1));
  for (let k = 0; k < 4; k++) {
    m.box(0, 3.3 + k * 3, 0.2, w + 0.2, 0.26, 0.6, '#f6ecd9');
    windows(m, 0, 4.4 + k * 3, 0.06, 8, 1, 2.5, 1.55, w / 8, 3, trim, k % 2 ? '#46616f' : '#3a5260');
    for (let i = 0; i < 8; i++) if ((i * 5 + k * 3) % 4 === 0) aircon(m, -w / 2 + (i + 0.5) * (w / 8), 3.7 + k * 3, 0.12);
  }
  m.box(0, 15.5, -7, w + 0.6, 0.4, 14.6, '#d9c9ad');
  for (let x = -w / 2 + 0.3; x < w / 2; x += 0.42) m.box(x, 15.9, 0.1, 0.05, 0.95, 0.05, '#2c3a37');
  m.box(0, 16.8, 0.1, w, 0.07, 0.08, '#2c3a37');
  return m.vertices();
}

export function addKantiBend(put: Put, kit: { railing: () => Float32Array; cableSpan: () => Float32Array }) {
  // `build` at s, d; the front turned to the road, or by `turn` from the direction of travel.
  const place = (build: () => Float32Array, s: number, d: number, radius: number, range: number, y = 0, turn = d > 0 ? -Math.PI / 2 : Math.PI / 2) => {
    const p = frame(s, d);
    put(build, p.x, p.z, radius, p.yaw + turn, y, range);
  };
  const stretch = (build: () => Float32Array, a: number, b: number, d: number, range: number) => {
    const c = frame((a + b) / 2, d);
    put(build, 0, 0, (b - a) / 2 + 12, 0, 0, range, c.x, c.z);
  };
  // Surface.
  const stops = [100 - kanti.drawEast, -90, -40, 10, 60, 110, 160, 210, 258, 306, 354, 402, 450, 498, 546, 594, 640, pathEnd];
  for (let i = 1; i < stops.length; i++) stretch(pathPaving(stops[i - 1], stops[i]), stops[i - 1], stops[i], 0, 130);

  // The army gate and its grounds.
  put(armyGateway, armyGate.x, armyGate.z, 11, 0, 0.14, 210);
  put(paradeDrive, armyGate.x, armyGate.z, 30, 0, 0, 150, armyGate.x, armyGate.z - 26);
  put(craneBlock, armyGate.x + 14, armyGate.z - 92, 40, 0.35, 0, 320);
  for (let i = 0; i < 6; i++) stretch(lawn(212 + i * 72, 212 + (i + 1) * 72), 212 + i * 72, 212 + (i + 1) * 72, -45, 150);

  // Fence, saplings, and big trees leaning over it.
  const trees = [1, 2, 3, 4, 5].map((n) => streetTree(n, 9.5 + (n % 3) * 1.4, 4 + (n % 2) * 0.8, n % 2 ? 1.5 : 0.4));
  put(paradeFence, armyGate.x - 12.6, armyGate.z, 5, 0, 0.14, 95);
  for (let s = 218.5; s < pathEnd - 12; s += 7.6) place(paradeFence, s, -wallRight(s) - 0.35, 5, 95, 0.14);
  const sapling = [0, 1, 2].map(guardedTree);
  treeGuards.forEach((s, i) => place(sapling[i % 3], s, -10.6, 2.6, 70, 0.14));
  for (let i = 0; i < 40; i++) {
    const s = 214 + i * 10.6 + 2.5 * Math.sin(i * 2.7);
    place(trees[(i * 2) % 5], s, -17 - 1.6 * Math.abs(Math.sin(i * 1.9)), 7, 150);
    if (i % 2) place(trees[(i * 3 + 1) % 5], s + 4, -27 - 3 * Math.sin(i), 7, 130);
    if (i % 3 === 0) place(trees[(i + 2) % 5], s - 3, -42 - 5 * Math.cos(i), 7, 150);
  }
  // Trees either side of the gate and at the mouth of the lane beside the shops.
  for (const [i, x, z] of [
    [0, -80, -404],
    [1, -83, -414],
    [2, -111, -403],
    [3, -118, -408],
    [4, -84, -428],
    [0, -112, -428],
  ])
    put(trees[i], x, z, 7, i, 0, 170);

  // Inner side. Compound walls close every gap between the buildings.
  const walls = [0, 1, 2].map(compoundWall);
  const run = (from: number, to: number, kind: number) => {
    // Bays are 8 m long on the inside of the curve, so step a little further along s.
    for (let s = from + 4; s <= to - 3.9; s += s > 248 ? 8.42 : 8) place(walls[kind], s, wallLeft(s) + 0.25, 5, 90, 0.14);
  };
  run(128, 152, 0);
  run(162, 210, 0);
  place(traumaCentre, 160, 29, 30, 210);
  place(cashKiosk, 214.5, 13.6, 4, 90, 0.14);
  run(226, 290, 1);
  place(collegeBlock('NURSING COLLEGE', '#eadfc8', '#3f6f8f'), 252, 29, 24, 200);
  run(298, 366, 2);
  place(collegeBlock('MEDICAL BLOCK', '#e6c3a8', '#8d4a38'), 318, 29, 24, 200);
  // A shop row with its goods on show; each kind of display shares one mesh.
  const cases = new Map<string, () => Float32Array>();
  const row = (names: string[], s: number, seed: number) => {
    place(() => houses(names, 6, seed), s, wallLeft(s) + 0.1, 16, 130);
    const p = frame(s, wallLeft(s) + 0.1),
      yaw = p.yaw - Math.PI / 2;
    names.forEach((name, i) => {
      const kind = merchandise(name);
      if (!cases.has(kind)) cases.set(kind, () => display(kind, 6));
      const u = (i - (names.length - 1) / 2) * 6;
      put(cases.get(kind)!, p.x + u * Math.cos(yaw), p.z - u * Math.sin(yaw), 4, yaw, 0, 48);
    });
  };
  row(['PHARMACY', 'CAFE', 'BOOKS', 'MOBILE'], 382, 3);
  row(['TRAVELS', 'CLINIC', 'TEA', 'OPTICAL'], 409, 8);
  run(436, 498, 1);
  place(collegeBlock('SCIENCE COLLEGE', '#efe5d0', '#2f6a52'), 466, 30, 24, 200);
  row(['BAKERY', 'SHOES', 'PHOTO', 'BANK'], 512, 5);
  row(['MOMO HOUSE', 'TOYS', 'PUJA STORE', 'CAFE'], 539, 12);
  run(554, 612, 0);
  place(collegeBlock('GIRLS SCHOOL', '#e9d3c0', '#7c3f56'), 583, 30, 24, 200);
  // A taller second row keeps the open ground behind out of sight.
  const back = [2, 6, 13].map((seed) => () => houses(['', '', '', ''], 6.4, seed));
  for (let i = 0; i < 17; i++) place(back[i % 3], 222 + i * 23.5, 48, 17, 170, i % 2 ? 2 : 0);
  // Where the bend straightens into Jamal.
  row(['GIFTS', 'COFFEE'], 620.5, 4);
  place(jamalCorner, 646, 12.3, 20, 170);

  // Shade trees behind the walls, lamps, railings and cables.
  for (let i = 0; i < 34; i++) {
    const s = 170 + i * 13.4;
    if ((s > 368 && s < 424) || (s > 498 && s < 554) || s > 612) continue;
    place(trees[(i * 3) % 5], s, 16.2 + 1.2 * Math.sin(i * 2.1), 7, 140);
  }
  for (const l of bendLamps) place(solarLamp, l.s, l.side * (l.side > 0 ? kerbLeft(l.s) : kerbRight(l.s)) + l.side * 0.8, 5, 120, 0.14);
  for (const [a, b] of bendRails) for (let s = a + 5; s <= b - 4.9; s += 10) place(kit.railing, s, kerbLeft(s) + 0.35, 5.4, 64, -0.02);
  for (let s = 200; s < 640; s += 20.8) place(kit.cableSpan, s, wallLeft(s) - 1.2, 21, 82, 0.14);
}
