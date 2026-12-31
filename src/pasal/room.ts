// Pahiran, the walk-in clothing and shoe shop in Chautari. A warm pine room
// after the owner's reference photo: plank walls, open cubby shelving behind a
// wooden counter, black and pine slats, square ceiling panels and a grey wood
// floor. Women's sets stand on the left, men's on the right, shoes on the table.
import { villageMesh, type V } from '../lounge/mesh';
import type { Look } from '../character/catalog';
import type { Vehicle } from '../vehicles/garage';
import { gap, type Exit } from '../world/exitDoor';
import { garments, footwear, type GarmentName, type ItemName, type ShoeName } from './catalog';

export const bounds = { left: -6.2, right: 6.2, back: -15, front: 2, height: 4 };
export const exit: Exit = { z: bounds.front - 0.05, side: 1, to: 'Chautari' };
export const table = { x: 0, z: -5.6, w: 4.2, d: 1.4, h: 0.82 };
export const counter = { x: 0, z: -12.2, w: 4.4, d: 1.05, h: 1.05 };
export const keeper = { x: 0.7, z: -13.15, yaw: 0 };
export const rail = { x: 3.7, z: 0.95, w: 3.6 };
export const spawn = { x: 0, z: -1.4, yaw: Math.PI };

/** A shop: its room, layout and displays. All of them share one screen and one renderer. */
type Spot = { x: number; z: number; yaw: number; y: number };
export type Clothing = Spot & { kind: 'garment' | 'shoe' | 'jewel'; name: ItemName };
export type Display = Clothing | (Spot & { kind: 'bike'; name: Vehicle });
export type Store = {
  key: 'pahiran' | 'gamepal' | 'jewellery' | 'pangra' | 'phatphate';
  title: string;
  kicker: string;
  exit: Exit;
  /** 0 pine and grey planks, 1 dark parquet under chandeliers, 2 a workshop's polished floor,
   *  3 clay tiles. */
  style: number;
  bounds: typeof bounds;
  spawn: typeof spawn;
  keeper: typeof keeper;
  /** Who stands behind the counter, and what they wear when it is not the usual daura. */
  keeperName: string;
  keeperLook?: Partial<Look>;
  displays: Display[];
  nearest: (x: number, z: number) => number;
  clear: (x: number, z: number) => boolean;
  mesh: () => Float32Array;
  hint: string;
  greeting: string;
};

const rows = [-2.9, -5.4, -7.9, -10.4];
export const displays: Display[] = [
  ...garments.filter((g) => g.store === 'Pahiran').map((g, i) => {
    const women = g.who === 'Women';
    const k = women ? i : i - 4;
    return {
      kind: 'garment' as const,
      name: g.name as GarmentName,
      x: women ? -4.5 : 4.5,
      z: rows[k],
      yaw: women ? Math.PI / 2 - 0.42 : -Math.PI / 2 + 0.42,
      y: 0.2,
    };
  }),
  ...footwear.map((s, i) => ({
    kind: 'shoe' as const,
    name: s.name as ShoeName,
    x: table.x - 1.6 + i * 0.8,
    z: table.z,
    yaw: 0.35 - i * 0.17,
    y: table.h + 0.065,
  })),
];

/** The display the player is standing at, or -1. */
export function nearest(x: number, z: number) {
  let best = -1,
    dist = Infinity;
  displays.forEach((d, i) => {
    const r = d.kind === 'garment' ? Math.hypot(d.x - x, d.z - z) : Math.abs(d.x - x) + 0.6 * Math.abs(d.z - z);
    const reach = d.kind === 'garment' ? 1.95 : 1.25;
    if (r < reach && r < dist) {
      best = i;
      dist = r;
    }
  });
  return best;
}

export function clear(x: number, z: number) {
  const inBox = (cx: number, cz: number, w: number, d: number, pad = 0.32) =>
    Math.abs(x - cx) < w / 2 + pad && Math.abs(z - cz) < d / 2 + pad;
  return (
    x > bounds.left + 0.45 &&
    x < bounds.right - 0.45 &&
    z < bounds.front - 0.3 &&
    z > bounds.back + 0.75 &&
    !inBox(table.x, table.z, table.w, table.d) &&
    !inBox(counter.x, counter.z, counter.w, counter.d) &&
    !inBox(rail.x, rail.z, rail.w, 0.7, 0.2) &&
    Math.hypot(x - keeper.x, z - keeper.z) > 0.6 &&
    displays.every((d) => d.kind !== 'garment' || Math.hypot(x - d.x, z - d.z) > 0.95)
  );
}

// ---------------------------------------------------------------- letters
// A 5 x 7 block font for the painted signboards.
const glyphs: Record<string, string> = {
  P: '11110100011000111110100001000010000',
  A: '01110100011000111111100011000110001',
  H: '10001100011000111111100011000110001',
  I: '11111001000010000100001000010011111',
  R: '11110100011000111110101001001010001',
  N: '10001110011010110011100011000110001',
  S: '01111100001000001110000010000111110',
  O: '01110100011000110001100011000101110',
  T: '11111001000010000100001000010000100',
  G: '01110100011000010111100011000101111',
  M: '10001110111010110101100011000110001',
  E: '11111100001000011110100001000011111',
  L: '10000100001000010000100001000011111',
  D: '11110100011000110001100011000111110',
  C: '01111100001000010000100001000001111',
  W: '10001100011000110101101011101110001',
  Y: '10001100010101000100001000010000100',
  B: '11110100011000111110100011000111110',
  J: '00111000100001000010000101001001100',
  K: '10001100101010011000101001001010001',
  U: '10001100011000110001100011000101110',
  '0': '01110100011001110101110011000101110',
  '2': '01110100010000100010001000100011111',
};
export function letters(m: ReturnType<typeof villageMesh>, text: string, x: number, y: number, z: number, cell: number, color: string, axis: 'x' | 'z' = 'x') {
  const width = text.length * 6 * cell - cell;
  [...text].forEach((ch, k) => {
    const g = glyphs[ch];
    if (!g) return;
    for (let i = 0; i < 35; i++) {
      if (g[i] !== '1') continue;
      const u = -width / 2 + (k * 6 + (i % 5)) * cell + cell / 2,
        v = y + (6 - Math.floor(i / 5)) * cell;
      if (axis === 'x') m.box(x + u, v, z, cell * 0.92, cell * 0.92, cell * 0.5, color);
      else m.box(x, v, z - u, cell * 0.5, cell * 0.92, cell * 0.92, color);
    }
  });
}

const hash = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const pine = ['#c99a62', '#d3a56c', '#bf8e58', '#d8ad78', '#c69460'];
const plank = (a: number, b: number) => pine[Math.floor(hash(a, b) * pine.length)];

export function shopRoom() {
  const m = villageMesh();
  const { box, quad, branch, crown } = m;
  const { left, right, back, front, height } = bounds;

  // Grey wood floor is drawn by the floor shader. Ceiling and lights.
  quad([left, height, front], [right, height, front], [right, height, back], [left, height, back], '#e6dfd1');
  for (let z = -1.6; z > back + 1; z -= 3.6)
    for (const x of [-3.4, 0, 3.4]) {
      box(x, height - 0.03, z, 1.05, 0.03, 1.05, '#cfc8ba');
      box(x, height - 0.05, z, 0.86, 0.02, 0.86, '#ffffff');
    }
  // A dropped soffit band over the counter, like the reference.
  box(0, height - 0.32, back + 3.4, 9.4, 0.32, 1.1, '#e9e2d4');
  for (const x of [-2.4, 0, 2.4]) box(x, height - 0.35, back + 3.4, 0.42, 0.02, 0.42, '#ffffff');

  // Horizontal pine planks on the side and back walls.
  for (let k = 0; k < 16; k++) {
    const y = k * 0.25;
    for (let s = 0; s < 3; s++) {
      const c = plank(k, s);
      if (s === 0) box(left + 0.05, y, (front + back) / 2, 0.1, 0.235, front - back, c);
      if (s === 1) box(right - 0.05, y, (front + back) / 2, 0.1, 0.235, front - back, c);
      if (s === 2) box(0, y, back + 0.05, right - left, 0.235, 0.1, c);
    }
    box(left + 0.02, y + 0.235, (front + back) / 2, 0.06, 0.015, front - back, '#6e4a2c');
    box(right - 0.02, y + 0.235, (front + back) / 2, 0.06, 0.015, front - back, '#6e4a2c');
    box(0, y + 0.235, back + 0.02, right - left, 0.015, 0.06, '#6e4a2c');
    // Front wall either side of the door.
    for (const side of [-1, 1]) {
      const w = (right - left) / 2 - gap.half;
      box(side * (gap.half + w / 2), y, front - 0.05, w, 0.235, 0.1, plank(k, 7 + side));
    }
  }
  box(0, gap.height, front - 0.05, gap.half * 2, height - gap.height, 0.1, plank(3, 9));
  // Skirting.
  box(left + 0.12, 0, (front + back) / 2, 0.06, 0.12, front - back, '#5e3e25');
  box(right - 0.12, 0, (front + back) / 2, 0.06, 0.12, front - back, '#5e3e25');

  // Open cubby shelving across the back wall.
  const cols = 7,
    cw = 1.3,
    sx = -((cols - 1) * cw) / 2;
  const shelfZ = back + 0.42;
  box(0, 0.9, shelfZ, cols * cw + 0.1, 0.06, 0.6, '#d9ad72');
  for (let r = 0; r <= 3; r++) box(0, 0.9 + r * 0.82, shelfZ, cols * cw + 0.1, 0.05, 0.62, '#e0b47a');
  for (let c = 0; c <= cols; c++) box(sx - cw / 2 + c * cw, 0.9, shelfZ, 0.06, 2.48, 0.62, '#d4a56a');
  box(0, 0, shelfZ, cols * cw + 0.1, 0.9, 0.6, '#c89a60');
  const stacks = [
    ['#8e1f2f', '#b8323f', '#6b1d2e', '#c94a4a'],
    ['#1f3c8c', '#2f56b0', '#18306c', '#4a74c8'],
    ['#202024', '#3a3a40', '#151518', '#4c4c52'],
    ['#1b6b44', '#2a8a58', '#e4b33a', '#155a38'],
    ['#efe7d8', '#d8c8a8', '#f6f0e4', '#c9b58e'],
  ];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < 3; r++) {
      const cx = sx + c * cw,
        y = 0.95 + r * 0.82;
      const kind = (c * 3 + r * 5) % 7;
      if (kind === 3) {
        // Topi boxes: drums with a woven band.
        for (let k = 0; k < 2; k++) {
          const px = cx - 0.26 + k * 0.52;
          box(px, y, shelfZ, 0.42, 0.2, 0.42, ['#c62f3a', '#e6b33c'][k]);
          box(px, y + 0.2, shelfZ, 0.42, 0.05, 0.42, '#f3e7c9');
          box(px, y + 0.25, shelfZ, 0.42, 0.16, 0.42, ['#1d3f8e', '#c62f3a'][k]);
        }
      } else if (kind === 5 && r === 1) {
        // A framed picture and a small plant.
        box(cx - 0.2, y, shelfZ - 0.2, 0.46, 0.56, 0.04, '#3a2618');
        box(cx - 0.2, y + 0.05, shelfZ - 0.18, 0.38, 0.46, 0.02, '#e8d7b0');
        box(cx + 0.36, y, shelfZ, 0.18, 0.18, 0.18, '#b85d3a');
        crown(cx + 0.36, y + 0.34, shelfZ, 0.2, '#3f8a43');
      } else {
        // Folded clothes in plastic, stacked two or three high.
        const set = stacks[(c + r) % stacks.length];
        for (let k = 0; k < 2; k++)
          for (let h = 0; h < 3 - ((c + k) % 2); h++)
            box(cx - 0.3 + k * 0.6, y + h * 0.16, shelfZ + 0.02, 0.52, 0.15, 0.48, set[(h + k * 2) % 4], '#f2f4f6');
      }
    }
  // Signboard above the shelves.
  box(0, 3.42, back + 0.12, 3.6, 0.5, 0.06, '#1d4d3a');
  box(0, 3.4, back + 0.11, 3.7, 0.54, 0.04, '#c9a24a');
  letters(m, 'PAHIRAN', 0, 3.5, back + 0.17, 0.05, '#f3d68a');

  // Wooden counter, monitor and pot plant.
  const { x: cxs, z: czs, w: cwid, d: cdep, h: chi } = counter;
  box(cxs, 0, czs, cwid, chi - 0.05, cdep, '#d8a96c');
  box(cxs, chi - 0.05, czs, cwid + 0.12, 0.06, cdep + 0.12, '#e4b97e');
  for (let i = 0; i < 9; i++) box(cxs - cwid / 2 + 0.25 + i * 0.49, 0.12, czs + cdep / 2 + 0.005, 0.03, chi - 0.25, 0.02, '#bf8f55');
  box(cxs - 1.1, chi, czs - 0.15, 0.9, 0.55, 0.05, '#18181c');
  box(cxs - 1.1, chi + 0.08, czs - 0.12, 0.82, 0.42, 0.02, '#2b3a4e');
  box(cxs - 1.1, chi, czs - 0.05, 0.08, 0.1, 0.16, '#cfcfd4');
  box(cxs - 0.35, chi, czs + 0.1, 0.32, 0.06, 0.22, '#e9e9ee');
  box(cxs + 0.9, chi, czs, 0.26, 0.24, 0.26, '#b4613c');
  crown(cxs + 0.9, chi + 0.52, czs, 0.3, '#3a8a40');
  crown(cxs + 1.0, chi + 0.7, czs + 0.05, 0.2, '#4ca04f');
  // A leather chair behind the counter.
  box(keeper.x - 1.6, 0.45, czs - 0.9, 0.7, 0.12, 0.7, '#5a2e22');
  box(keeper.x - 1.6, 0.57, czs - 1.22, 0.7, 0.9, 0.12, '#5a2e22');

  // Black and pine vertical slats along the right wall near the back.
  for (let i = 0; i < 26; i++) {
    const z = back + 1.4 + i * 0.16;
    box(right - 0.14, 0, z, 0.08, height - 0.1, 0.07, i % 3 === 1 ? '#1c1b1f' : '#c99a62');
  }
  // Wall television.
  box(right - 0.18, 1.8, back + 6.4, 0.06, 1.0, 1.7, '#141418');
  box(right - 0.21, 1.86, back + 6.4, 0.02, 0.88, 1.58, '#3a2a40');
  box(right - 0.22, 2.1, back + 6.6, 0.01, 0.4, 0.5, '#c0464a');
  box(right - 0.22, 1.95, back + 6.0, 0.01, 0.3, 0.6, '#e8b04a');

  // Plants by the door and in the back corners.
  for (const [x, z] of [[left + 0.7, front - 0.7], [right - 0.7, back + 0.9], [left + 0.7, back + 0.9]] as const) {
    box(x, 0, z, 0.46, 0.46, 0.46, '#b4613c');
    box(x, 0.46, z, 0.5, 0.05, 0.5, '#9a4f30');
    crown(x, 0.95, z, 0.42, '#357a3a');
    crown(x + 0.1, 1.3, z - 0.05, 0.3, '#4a9a4a');
    crown(x - 0.08, 1.55, z + 0.06, 0.2, '#5aac58');
  }

  // Chrome rail of shirts by the door, as in the reference.
  const { x: rx, z: rz, w: rw } = rail;
  for (const side of [-1, 1]) {
    branch([rx + (side * rw) / 2, 0, rz], [rx + (side * rw) / 2, 1.82, rz], 0.03, 0.03, '#cfd3d8');
    box(rx + (side * rw) / 2, 0, rz, 0.5, 0.04, 0.5, '#b7bcc3');
  }
  branch([rx - rw / 2, 1.8, rz], [rx + rw / 2, 1.8, rz], 0.025, 0.025, '#dfe3e8');
  const shirts = ['#5a1f2a', '#f2f2f2', '#1c2c4c', '#b5303a', '#e4e0d4', '#2c5a3a', '#d9772e', '#3a3a7a', '#9a2a2a', '#e8d9b8', '#20304a', '#c95f6a', '#4a2a2a', '#7a8a9a'];
  shirts.forEach((c, i) => {
    const x = rx - rw / 2 + 0.2 + (i * (rw - 0.4)) / (shirts.length - 1);
    box(x, 1.74, rz, 0.02, 0.06, 0.34, '#cfd3d8');
    box(x, 0.92, rz, 0.07, 0.82, 0.5, c);
    // Checks and stripes on alternate shirts.
    if (i % 3 !== 2)
      for (let k = 0; k < 5; k++) box(x + 0.037, 1.0 + k * 0.15, rz, 0.005, 0.03, 0.5, i % 2 ? '#20202a' : '#f4f0e6');
    box(x, 1.62, rz + 0.18, 0.08, 0.1, 0.12, c);
  });

  // Display table for the shoes, with a Soontara card.
  const { x: tx, z: tz, w: tw, d: td, h: th } = table;
  box(tx, th - 0.06, tz, tw, 0.06, td, '#e2b47a');
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const)
    box(tx + dx * (tw / 2 - 0.12), 0, tz + dz * (td / 2 - 0.12), 0.08, th - 0.06, 0.08, '#8a5a34');
  box(tx, 0.2, tz, tw - 0.3, 0.03, td - 0.3, '#c99a62');
  displays.forEach((d) => {
    if (d.kind !== 'shoe') return;
    box(d.x, th, d.z, 0.62, 0.05, 0.62, '#f4efe6');
    box(d.x, th + 0.05, d.z, 0.56, 0.012, 0.56, '#d9c9a8');
  });
  box(tx, th, tz + td / 2 - 0.08, 1.2, 0.22, 0.04, '#1a1a22');
  letters(m, 'SOONTARA', tx, th + 0.04, tz + td / 2 - 0.055, 0.02, '#f2c84b');

  // Round wooden plinths for the mannequins, with a brass ring.
  displays.forEach((d) => {
    if (d.kind !== 'garment') return;
    const ring = (r: number, y: number, h: number, c: string) => {
      const pts: V[] = [];
      for (let i = 0; i <= 32; i++) pts.push([d.x + r * Math.sin((i / 32) * Math.PI * 2), y, d.z + r * Math.cos((i / 32) * Math.PI * 2)]);
      for (let i = 0; i < 32; i++) {
        quad(pts[i], pts[i + 1], [pts[i + 1][0], y + h, pts[i + 1][2]], [pts[i][0], y + h, pts[i][2]], c);
        m.tri([d.x, y + h, d.z], [pts[i][0], y + h, pts[i][2]], [pts[i + 1][0], y + h, pts[i + 1][2]], c);
      }
    };
    ring(0.62, 0, 0.16, '#a8753f');
    ring(0.64, 0.16, 0.025, '#d8ad4a');
    ring(0.6, 0.185, 0.015, '#d9b07a');
  });
  return m.vertices();
}

export const pahiranStore: Store = {
  key: 'pahiran',
  title: 'Pahiran',
  kicker: 'CHAUTARI · CLOTHES AND SHOES',
  exit,
  style: 0,
  bounds,
  spawn,
  keeper,
  keeperName: 'DIDI · PAHIRAN',
  displays,
  nearest,
  clear,
  mesh: shopRoom,
  hint: "Women's sets on the left, men's on the right, shoes on the table",
  greeting: 'Namaste! Everything here is handmade. Try anything on.',
};
