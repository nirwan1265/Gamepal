// Gamepal Jewellery on Durbar Marg, beside Gamepal Clothing. The same boutique
// as the clothing store in the shop's own green. Three displays: a glass island
// down the centre with the necklaces on velvet busts, and wall cases on the left
// (for earrings) and right (for bracelets).
import { villageMesh } from '../lounge/mesh';
import { jewellery, type JewelName } from './catalog';
import { boutique, round, shell } from './gamepal';
import type { Display, Store } from './room';

const { bounds, exit, spawn, keeper, counter, urns } = boutique;
const island = { x: 0, z: -7.6, w: 1.7, d: 10, h: 0.92 };
const cases = { x: 7.45, z: -7.7, w: 0.95, d: 11, h: 0.92 };

// Necklaces on the island, six facing each aisle; earrings along the left case,
// bracelets along the right, each facing into the room.
const necklaces = jewellery.filter((j) => j.kind === 'Necklace'),
  earrings = jewellery.filter((j) => j.kind === 'Earrings'),
  bracelets = jewellery.filter((j) => j.kind === 'Bracelet');
const displays: Display[] = [
  ...necklaces.map((j, i) => {
    const side = i < 6 ? -1 : 1;
    return { kind: 'jewel' as const, name: j.name as JewelName, x: side * 0.45, z: -3.4 - (i % 6) * 1.65, yaw: side * (Math.PI / 2), y: island.h };
  }),
  ...earrings.map((j, i) => ({ kind: 'jewel' as const, name: j.name as JewelName, x: -cases.x + 0.2, z: -2.75 - i * 0.98, yaw: Math.PI / 2, y: cases.h })),
  ...bracelets.map((j, i) => ({ kind: 'jewel' as const, name: j.name as JewelName, x: cases.x - 0.2, z: -2.95 - i * 1.36, yaw: -Math.PI / 2, y: cases.h })),
];
const atIsland = (d: Display) => Math.abs(d.x) < 1;

function nearest(x: number, z: number) {
  let best = -1,
    dist = Infinity;
  displays.forEach((d, i) => {
    // Near the island you browse necklaces; nearer the walls, that side's case.
    if (Math.sign(d.x) !== Math.sign(x) || atIsland(d) !== Math.abs(x) < 3.2) return;
    const r = Math.hypot((d.x - x) * 0.1, d.z - z);
    if (r < (atIsland(d) ? 0.85 : 0.5) && r < dist) {
      best = i;
      dist = r;
    }
  });
  return best;
}

function clear(x: number, z: number) {
  const inBox = (cx: number, cz: number, w: number, d: number, pad = 0.32) => Math.abs(x - cx) < w / 2 + pad && Math.abs(z - cz) < d / 2 + pad;
  return (
    x > bounds.left + 0.45 &&
    x < bounds.right - 0.45 &&
    z < bounds.front - 0.3 &&
    z > bounds.back + 0.75 &&
    !inBox(island.x, island.z, island.w, island.d) &&
    !inBox(cases.x, cases.z, cases.w, cases.d) &&
    !inBox(-cases.x, cases.z, cases.w, cases.d) &&
    !inBox(counter.x, counter.z, counter.w, counter.d) &&
    urns.every((u) => Math.hypot(x - u.x, z - u.z) > 0.75) &&
    Math.hypot(x - keeper.x, z - keeper.z) > 0.6
  );
}

const green = '#1d5a47',
  greenDark = '#164638',
  velvet = '#1b4d3c',
  velvetLight = '#24604b',
  gold = '#c99a45',
  brass = '#d8b46a',
  walnut = '#3e2418';

function showroom() {
  const m = villageMesh();
  const { box, branch } = m;
  const disc = round(m);
  const { height } = bounds;
  shell(m, { wall: green, wallDark: greenDark, ceiling: '#13211b' }, [
    [-3.4, -4.4],
    [3.4, -4.4],
    [-3.4, -10.6],
    [3.4, -10.6],
    [0, -1.1],
  ]);

  // Green runners with gold borders down both aisles.
  for (const s of [-1, 1]) {
    box(s * 3.4, 0.003, -7.2, 2.5, 0.012, 12.6, '#123a2e');
    box(s * 3.4, 0.016, -7.2, 2.2, 0.004, 12.3, '#c8a060');
    box(s * 3.4, 0.021, -7.2, 2.0, 0.004, 12.1, '#17473a');
    for (let i = 0; i < 10; i++) {
      box(s * 3.4, 0.026, -1.8 - i * 1.2, 0.42, 0.003, 0.42, '#d8b46a');
      box(s * 3.4, 0.029, -1.8 - i * 1.2, 0.24, 0.003, 0.24, '#0f2e25');
    }
  }

  // The centre island: walnut base, gold rails, velvet top, a raised spine and a glass case frame.
  const { x, z, w, d, h } = island;
  box(x, 0, z, w + 0.12, 0.08, d + 0.12, brass);
  box(x, 0.08, z, w, h - 0.18, d, walnut);
  for (let i = 0; i < 8; i++) {
    const zz = z - d / 2 + 0.62 + (i * (d - 1.24)) / 7;
    for (const s of [-1, 1]) {
      box(x + s * (w / 2 + 0.005), 0.2, zz, 0.02, 0.48, 1.0, '#4d2e1f');
      box(x + s * (w / 2 + 0.012), 0.2, zz, 0.014, 0.02, 1.0, gold);
      box(x + s * (w / 2 + 0.012), 0.66, zz, 0.014, 0.02, 1.0, gold);
    }
  }
  box(x, h - 0.1, z, w + 0.06, 0.03, d + 0.06, brass);
  box(x, h - 0.07, z, w, 0.07, d, velvet);
  box(x, h, z, 0.28, 0.12, d - 0.4, velvetLight);
  box(x, h + 0.12, z, 0.3, 0.015, d - 0.38, gold);
  for (let i = 0; i < 6; i++) {
    // A jewel spot lamp over each pair of busts.
    const zz = -3.4 - i * 1.65;
    branch([x, height, zz], [x, 2.35, zz], 0.012, 0.012, '#8a6a3a');
    disc(x, 2.18, zz, 0.16, 0.17, '#e9d3a2', '#fff1c8', 14);
  }
  const top = 1.74;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 4; i++) box(x + s * (w / 2 - 0.02), h, z - d / 2 + (i * d) / 4, 0.035, top - h, 0.035, gold);
    box(x + s * (w / 2 - 0.02), top, z, 0.04, 0.04, d, gold);
    box(x, top, z + s * (d / 2), w, 0.04, 0.04, gold);
    box(x, h, z + s * (d / 2), w, 0.04, 0.035, gold);
    for (let k = 1; k < 4; k++) box(x + s * (w / 2 - 0.02), top - 0.08, z - d / 2 + (k * d) / 4, 0.015, 0.015, 1.2, '#f0e2c0');
  }

  // Wall cases on both sides: walnut base, velvet back with gold frames and tiered velvet steps.
  for (const s of [-1, 1]) {
    const cx = s * cases.x;
    box(cx, 0, cases.z, cases.w, cases.h - 0.06, cases.d, walnut);
    box(cx - s * (cases.w / 2), 0.15, cases.z, 0.02, 0.6, cases.d - 0.2, '#4d2e1f');
    box(cx, cases.h - 0.06, cases.z, cases.w + 0.06, 0.03, cases.d + 0.06, brass);
    box(cx, cases.h - 0.03, cases.z, cases.w, 0.06, cases.d, velvet);
    box(cx + s * 0.25, cases.h, cases.z, 0.4, 0.16, cases.d - 0.3, velvetLight);
    box(cx + s * 0.3, cases.h + 0.16, cases.z, 0.3, 0.16, cases.d - 0.3, velvet);
    box(s * (bounds.right - 0.08), cases.h, cases.z, 0.04, 1.08, cases.d, greenDark);
    for (let i = 0; i < 5; i++) {
      const zz = cases.z - cases.d / 2 + 1.1 + i * 2.2;
      box(s * (bounds.right - 0.1), 1.0, zz, 0.03, 0.9, 1.9, gold);
      box(s * (bounds.right - 0.12), 1.03, zz, 0.02, 0.84, 1.84, velvet);
    }
    for (let i = 0; i <= 4; i++) box(cx - s * (cases.w / 2 - 0.02), cases.h, cases.z - cases.d / 2 + (i * cases.d) / 4, 0.035, 0.95, 0.035, gold);
    box(cx - s * (cases.w / 2 - 0.02), cases.h + 0.95, cases.z, 0.04, 0.04, cases.d, gold);
  }
  return m.vertices();
}

export const jewelleryStore: Store = {
  key: 'jewellery',
  title: 'Gamepal Jewellery',
  kicker: 'DURBAR MARG · NECKLACES · EARRINGS · BRACELETS',
  exit,
  style: 1,
  bounds,
  spawn,
  keeper,
  keeperName: 'STYLIST · GAMEPAL JEWELLERY',
  displays,
  nearest,
  clear,
  mesh: showroom,
  hint: 'Necklaces on the centre island, earrings on the left wall, bracelets on the right',
  greeting: 'Welcome to Gamepal Jewellery. Try any piece on.',
};
