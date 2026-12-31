// Pangra Cycles, the walk-in bike shop in Chautari: two bicycles on the left, the motorbike on a
// round stage on the right, and a working repair corner at the back. Rent a bike or buy it here.
import type { V, VillageMesh } from '../lounge/mesh';
import { villageMesh } from '../lounge/mesh';
import { brands } from '../vehicles/garage';
import { gap, type Exit } from '../world/exitDoor';
import { furniture, nearestBike, stage } from './bikeShop';
import { letters, type Display, type Store } from './room';

const bounds = { left: -6.6, right: 6.6, back: -14.4, front: 2, height: 4.2 };
const exit: Exit = { z: bounds.front - 0.05, side: 1, to: 'Chautari' };
const counter = { x: 3.4, z: -11.6, w: 3.4, d: 0.95, h: 1.05 };
const keeper = { x: 3.5, z: -12.65, yaw: 0 };
const bench = { x: -2.9, z: -13.75, w: 6, d: 0.8, h: 0.92 };
const standAt = { x: -1.5, z: -11.9 };
const rack = { x: 6.05, z: -0.9, w: 0.7, d: 3.4 };

const side = Math.PI / 2 - 0.32; // show the right-hand side, turned a little to the door
const displays: Display[] = [
  { kind: 'bike', name: 'rani', x: -4.1, z: -3.6, yaw: side, y: 0.2 },
  { kind: 'bike', name: 'hawa', x: -4.1, z: -7.6, yaw: side, y: 0.2 },
  { kind: 'bike', name: 'gaida', x: 3.7, z: -5.8, yaw: side, y: 0.26 },
];

function clear(x: number, z: number) {
  const inBox = (b: { x: number; z: number; w: number; d: number }, pad = 0.32) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad;
  return (
    x > bounds.left + 0.45 &&
    x < bounds.right - 0.45 &&
    z < bounds.front - 0.3 &&
    z > bounds.back + 0.6 &&
    !inBox(counter) &&
    !inBox(bench) &&
    !inBox(rack) &&
    Math.hypot(x - standAt.x, z - standAt.z) > 1.05 &&
    Math.hypot(x - keeper.x, z - keeper.z) > 0.6 &&
    displays.every((d) => (d.name === 'gaida' ? Math.hypot(x - d.x, z - d.z) > stage + 0.2 : !inBox({ x: d.x, z: d.z, w: 2.7, d: 1.7 }, 0.2)))
  );
}

const teal = '#145765',
  deep = '#0f434f',
  gold = '#ffbb44',
  cream = '#fff1ca',
  dark = '#1d1b29',
  steel = '#a9b0b8',
  wood = '#c08f58',
  red = '#c8202c',
  tau = Math.PI * 2;

function room() {
  const m = villageMesh();
  const { box, quad, branch, crown } = m;
  const { card, hoop, hexagon, platform, roundStage, helmetRack, workbench, repairStand, rhino } = furniture(m, bounds.height);
  const { left, right, back, front, height } = bounds;
  const mid = (front + back) / 2,
    deepness = front - back;

  // Walls: teal below, warm white above, with a yellow line between. Brick at the back.
  for (const s of [-1, 1]) {
    const x = s < 0 ? left + 0.05 : right - 0.05;
    box(x, 0, mid, 0.1, 1.2, deepness, teal);
    box(x, 1.2, mid, 0.12, 0.07, deepness, gold);
    box(x, 1.27, mid, 0.1, height - 1.27, deepness, '#efe8d8');
    box(x - s * 0.07, 0, mid, 0.05, 0.12, deepness, dark);
    for (let i = 0; i < 9; i++) box(x - s * 0.06, 0.14, back + 1 + i * 1.8, 0.02, 1.0, 0.05, '#1f7383');
  }
  for (let r = 0; r < 28; r++)
    for (let c = 0; c < 23; c++) {
      const w = 0.59,
        bx = left + 0.28 + c * w - (r % 2) * 0.28;
      if (bx < left + 0.2 || bx > right - 0.2) continue;
      const tone = ['#9a4b35', '#a6553c', '#8d422f', '#b06045'][(r * 7 + c * 3 + ((r * c) % 5)) % 4];
      box(bx, r * 0.15, back + 0.05, w - 0.025, 0.128, 0.1, tone);
    }
  box(0, 0, back + 0.02, right - left, height, 0.05, '#cbb7a2');
  for (const s of [-1, 1]) {
    const w = (right - left) / 2 - gap.half,
      x = s * (gap.half + w / 2);
    box(x, 0, front - 0.05, w, 1.2, 0.1, teal);
    box(x, 1.2, front - 0.05, w, 0.07, 0.12, gold);
    box(x, 1.27, front - 0.05, w, height - 1.27, 0.1, '#efe8d8');
  }
  box(0, gap.height, front - 0.05, gap.half * 2, height - gap.height, 0.1, '#efe8d8');

  // Dark ceiling with beams, a duct and six-sided lights over the bikes.
  quad([left, height, front], [right, height, front], [right, height, back], [left, height, back], '#24262d');
  for (let z = 0.4; z > back; z -= 2.4) box(0, height - 0.2, z, right - left, 0.2, 0.16, '#30333b');
  branch([1, height - 0.42, front - 0.4], [1, height - 0.42, back + 0.3], 0.21, 0.21, '#8e969f');
  for (let z = -1; z > back; z -= 1.9) branch([1, height - 0.42, z], [1, height - 0.42, z - 0.05], 0.235, 0.235, '#7a828b');
  hexagon(-4.1, -3.6, 1.05);
  hexagon(-4.1, -7.6, 1.05);
  hexagon(3.7, -5.8, 1.35);
  hexagon(3.7, -5.8, 0.72);
  hexagon(-2.4, -12, 0.95);
  hexagon(3.4, -11.9, 0.75);
  hexagon(-0.6, -0.8, 0.9);

  // Left: a wooden platform for each bicycle, and the maker's pinwheel on the wall.
  for (const d of displays) {
    if (d.name === 'gaida') continue;
    platform(d.x, d.z);
    card(d.x + 1.02, d.z + 0.66, d.name === 'rani' ? '#35c3cf' : '#c07b45');
  }
  const onLeft = (z: number, y: number): V => [left + 0.115, y, z];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau,
      b = a + tau / 13;
    const at = (r: number, t: number) => onLeft(-5.6 + r * Math.cos(t), 2.55 + r * Math.sin(t));
    quad(at(0.07, a), at(0.86, a), at(0.72, b), at(0.07, b), [red, gold, teal, '#f08a35'][i % 4]);
  }
  crown(left + 0.14, 2.55, -5.6, 0.1, cream);
  branch(onLeft(-5.6, 2.45), onLeft(-5.6, 1.3), 0.028, 0.028, wood);
  letters(m, brands.phirphire.toUpperCase(), left + 0.12, 3.02, -2.6, 0.052, deep, 'z');
  letters(m, 'RANI', left + 0.12, 2.6, -2.6, 0.04, '#2aa7b3', 'z');
  letters(m, brands.phirphire.toUpperCase(), left + 0.12, 3.02, -8.6, 0.052, deep, 'z');
  letters(m, 'HAWA', left + 0.12, 2.6, -8.6, 0.04, '#b06f3c', 'z');

  // Right: a round stage with a lit edge, and a red wall for the motorbike.
  const g = displays[2];
  roundStage(g.x, g.z);
  box(right - 0.13, 0.1, g.z, 0.06, 3.5, 5.0, '#8f1a24');
  box(right - 0.17, 0.1, g.z, 0.03, 0.08, 5.0, gold);
  box(right - 0.17, 3.52, g.z, 0.03, 0.08, 5.0, gold);
  // Letters on this wall run the other way, for a reader facing it.
  const rightWall = (z: number): VillageMesh => ({ ...m, box: (x, y, bz, ...rest) => box(x, y, 2 * z - bz, ...rest) });
  letters(rightWall(g.z), brands.gaida.toUpperCase(), right - 0.18, 2.62, g.z, 0.1, cream, 'z');
  rhino(right - 0.19, 1.62, g.z);
  card(g.x - 1.12, g.z + 1.3, red);

  // Helmets and gloves on a rack by the door.
  helmetRack(rack);

  // Counter: teal ribs, a wooden top, a till and small parts in jars.
  const { x: cx, z: cz, w, d, h } = counter;
  box(cx, 0, cz, w, h - 0.06, d, teal);
  for (let i = 0; i < 14; i++) box(cx - w / 2 + 0.14 + i * 0.24, 0.1, cz + d / 2 + 0.01, 0.1, h - 0.24, 0.03, '#1f7383');
  box(cx, h - 0.06, cz, w + 0.14, 0.07, d + 0.14, wood);
  box(cx, 0.5, cz + d / 2 + 0.035, 1.7, 0.36, 0.03, gold);
  letters(m, 'PANGRA', cx, 0.57, cz + d / 2 + 0.06, 0.03, deep);
  box(cx - 1.1, h, cz, 0.42, 0.12, 0.36, '#2b2d36');
  box(cx - 1.1, h + 0.12, cz - 0.1, 0.4, 0.28, 0.05, '#2b2d36');
  box(cx - 1.1, h + 0.16, cz - 0.07, 0.34, 0.2, 0.01, '#8fd0c4');
  for (let i = 0; i < 4; i++) {
    branch([cx + 0.35 + i * 0.27, h, cz - 0.1], [cx + 0.35 + i * 0.27, h + 0.22, cz - 0.1], 0.085, 0.085, ['#cfd6dc', '#d9b25a', '#9fb7c0', '#c98a5a'][i]);
    box(cx + 0.35 + i * 0.27, h + 0.22, cz - 0.1, 0.17, 0.03, 0.17, dark);
  }
  crown(cx - 0.45, h + 0.09, cz + 0.12, 0.1, '#ffd98a'); // a bell
  box(cx + 1.42, 0, cz - 1.7, 0.5, 0.5, 0.5, '#b4613c');
  crown(cx + 1.42, 0.95, cz - 1.7, 0.42, '#357a3a');
  crown(cx + 1.5, 1.32, cz - 1.66, 0.26, '#5aac58');

  // Behind the counter: tyres in a row on pegs.
  for (let i = 0; i < 5; i++) hoop(1.4 + i * 1.1, 3.0, back + 0.2, 0.4, 0.05, i % 2 ? '#b98149' : dark, 'z');
  for (let i = 0; i < 4; i++) hoop(1.95 + i * 1.1, 2.1, back + 0.2, 0.36, 0.045, i % 2 ? steel : dark, 'z');

  // Workbench with drawers, a vice, and tools on a board above it.
  workbench(bench, back);

  // Repair stand holding a bare frame, a truing stand's wheel, a pump and an oil can.
  repairStand(standAt.x, standAt.z, '#d6483b');
  const pump = { x: -5.75, z: -11.1 };
  branch([pump.x, 0.03, pump.z], [pump.x, 0.72, pump.z], 0.05, 0.05, '#2e62a8');
  branch([pump.x, 0.72, pump.z], [pump.x, 0.98, pump.z], 0.014, 0.014, steel);
  branch([pump.x - 0.2, 0.98, pump.z], [pump.x + 0.2, 0.98, pump.z], 0.026, 0.026, wood);
  box(pump.x, 0, pump.z, 0.36, 0.04, 0.16, dark);
  crown(pump.x + 0.09, 0.2, pump.z + 0.08, 0.07, cream);
  // Tyres piled on the floor, and a rubber mat under the repair stand.
  for (let i = 0; i < 5; i++) hoop(-5.8, 0.06 + i * 0.1, -12.1, 0.36, 0.055, i === 2 ? '#b98149' : dark, 'y');
  box(standAt.x, 0, standAt.z, 2.2, 0.012, 1.5, '#33363d');
  // Yellow floor lines round the displays and along the aisle, like a real workshop.
  for (const s of [-1, 1]) box(s * 1.55, 0, -4.6, 0.07, 0.006, 11, gold);
  // Plants by the door.
  for (const [x, z] of [[left + 0.75, 1.1], [right - 0.75, 1.35]] as const) {
    box(x, 0, z, 0.46, 0.46, 0.46, '#b4613c');
    crown(x, 0.95, z, 0.42, '#357a3a');
    crown(x + 0.1, 1.3, z - 0.05, 0.3, '#4a9a4a');
  }
  return m.vertices();
}

export const pangraStore: Store = {
  key: 'pangra',
  title: 'Pangra Cycles',
  kicker: 'CHAUTARI · RENT OR BUY A BIKE',
  exit,
  style: 2,
  bounds,
  spawn: { x: 0, z: -1.2, yaw: Math.PI },
  keeper,
  keeperName: 'DAI · PANGRA CYCLES',
  keeperLook: { outfit: 'Hoodie', fabric: '#145765', trim: '#ffbb44', hat: 'None' },
  displays,
  nearest: nearestBike(displays),
  clear,
  mesh: room,
  hint: 'Bicycles on the left, the motorbike on the right',
  greeting: 'Namaste! Rent one for 6 hours, or buy it and it is yours for good.',
};
