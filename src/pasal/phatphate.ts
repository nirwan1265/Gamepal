// Phatphate, the walk-in bike shop in Ason (the name is the sound of a motorbike). An old brick and
// timber house: two fast bicycles on the left, two motorbikes on round stages on the right, and the
// counter and workshop at the back under a carved window.
import type { V, VillageMesh } from '../lounge/mesh';
import { villageMesh } from '../lounge/mesh';
import { brands, vehicles } from '../vehicles/garage';
import { gap, type Exit } from '../world/exitDoor';
import { furniture, nearestBike, stage } from './bikeShop';
import { letters, type Display, type Store } from './room';

const bounds = { left: -7, right: 7, back: -16, front: 2, height: 4.4 };
const exit: Exit = { z: bounds.front - 0.05, side: 1, to: 'Ason' };
const counter = { x: -3.5, z: -13.1, w: 3.6, d: 0.95, h: 1.05 };
const keeper = { x: -3.6, z: -14.2, yaw: 0 };
const bench = { x: 3.4, z: -15.35, w: 6, d: 0.8, h: 0.92 };
const standAt = { x: 2.6, z: -13.2 };
const rack = { x: 6.45, z: -0.5, w: 0.7, d: 3.4 };
const tyres = { x: 0.1, z: -14.8, w: 0.9, d: 0.9 };

const side = Math.PI / 2 - 0.32; // show the right-hand side, turned a little to the door
const displays: Display[] = [
  { kind: 'bike', name: 'bijuli', x: -4.4, z: -4.2, yaw: side, y: 0.2 },
  { kind: 'bike', name: 'aandhi', x: -4.4, z: -8.6, yaw: side, y: 0.2 },
  { kind: 'bike', name: 'jhilke', x: 4.1, z: -4.4, yaw: side, y: 0.26 },
  { kind: 'bike', name: 'gaida220', x: 4.1, z: -9, yaw: side, y: 0.26 },
];
const isMotorbike = (d: Display) => d.kind === 'bike' && vehicles[d.name].motor;

function clear(x: number, z: number) {
  const inBox = (b: { x: number; z: number; w: number; d: number }, pad = 0.32) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad;
  return (
    x > bounds.left + 0.55 &&
    x < bounds.right - 0.55 &&
    z < bounds.front - 0.3 &&
    z > bounds.back + 0.6 &&
    ![counter, bench, rack, tyres].some((b) => inBox(b)) &&
    Math.hypot(x - standAt.x, z - standAt.z) > 1.05 &&
    Math.hypot(x - keeper.x, z - keeper.z) > 0.6 &&
    displays.every((d) => (isMotorbike(d) ? Math.hypot(x - d.x, z - d.z) > stage + 0.2 : !inBox({ x: d.x, z: d.z, w: 2.7, d: 1.7 }, 0.2)))
  );
}

const timber = '#3f261c',
  carved = '#5d3827',
  light = '#8a5636',
  gold = '#ffbb44',
  cream = '#fff1ca',
  dark = '#1d1b29',
  steel = '#a9b0b8',
  lime = '#b9ef3f',
  lilac = '#cdbcff',
  orange = '#ff8a2b',
  bricks = ['#9a4b35', '#a6553c', '#8d422f', '#b06045'],
  tau = Math.PI * 2;

function room() {
  const m = villageMesh();
  const { box, quad, branch, crown } = m;
  const { left, right, back, front, height } = bounds;
  const { card, hoop, hexagon, platform, roundStage, helmetRack, workbench, repairStand, rhino } = furniture(m, height);
  const mid = (front + back) / 2,
    deepness = front - back;

  // Side walls: a timber skirt, then brick between dark posts with carved brackets.
  const brick = (r: number, c: number) => bricks[(r * 7 + c * 3 + ((r * c) % 5)) % 4];
  for (const s of [-1, 1]) {
    const x = s < 0 ? left + 0.05 : right - 0.05;
    box(x, 0, mid, 0.08, height, deepness, '#c4ab95');
    for (let r = 0; r < 17; r++)
      for (let c = 0; c < 23; c++) {
        const z = back + 0.4 + c * 0.8 - (r % 2) * 0.4;
        if (z < back + 0.2 || z > front - 0.2) continue;
        box(x - s * 0.02, 1.02 + r * 0.2, z, 0.1, 0.172, 0.76, brick(r, c));
      }
    box(x - s * 0.03, 0, mid, 0.12, 0.94, deepness, carved);
    box(x - s * 0.05, 0.94, mid, 0.18, 0.08, deepness, timber);
    for (let i = 0; i < 30; i++) box(x - s * 0.1, 0.14, back + 0.35 + i * 0.6, 0.03, 0.68, 0.42, i % 2 ? '#663f2c' : '#6d4430');
    for (const z of [-2.55, -11.2, -15.7]) {
      const px = x - s * 0.14;
      box(px, 0, z, 0.26, height, 0.26, timber);
      for (const [y, h, w] of [[0, 0.24, 0.36], [1.06, 0.1, 0.33], [3.2, 0.14, 0.36]]) box(px, y, z, w, h, w, carved);
      box(px - s * 0.14, 1.6, z, 0.02, 1.2, 0.12, light);
      // A bracket leans out to hold the beam, with a gilded boss.
      branch([px - s * 0.06, 3.25, z], [px - s * 0.62, height - 0.3, z], 0.075, 0.1, carved);
      crown(px - s * 0.3, 3.72, z, 0.09, gold);
    }
  }
  // Back wall, and the front wall each side of the door.
  box(0, 0, back + 0.02, right - left, height, 0.05, '#c4ab95');
  for (let r = 0; r < 22; r++)
    for (let c = 0; c < 19; c++) {
      const x = left + 0.2 + c * 0.8 - (r % 2) * 0.4;
      if (x > left + 0.1 && x < right - 0.1) box(x, r * 0.2, back + 0.05, 0.76, 0.172, 0.1, brick(r + 3, c));
    }
  for (const s of [-1, 1]) {
    const w = (right - left) / 2 - gap.half,
      x = s * (gap.half + w / 2);
    box(x, 0, front - 0.05, w, 0.94, 0.1, carved);
    box(x, 0.94, front - 0.06, w, 0.08, 0.14, timber);
    box(x, 1.02, front - 0.05, w, height - 1.02, 0.1, '#a6553c');
  }
  box(0, gap.height, front - 0.05, gap.half * 2, height - gap.height, 0.1, '#a6553c');

  // Timber ceiling: boards, joists and heavy beams, with six-sided lights over the bikes.
  quad([left, height, front], [right, height, front], [right, height, back], [left, height, back], '#4a2e21');
  for (let z = front - 0.3; z > back; z -= 0.6) box(0, height - 0.09, z, right - left, 0.09, 0.12, timber);
  for (const z of [-2.55, -6.6, -11.2, -15.7]) box(0, height - 0.3, z, right - left, 0.26, 0.24, timber), box(0, height - 0.32, z, right - left, 0.03, 0.28, light);
  for (const d of displays) {
    hexagon(d.x, d.z, isMotorbike(d) ? 1.3 : 1.05);
    if (isMotorbike(d)) hexagon(d.x, d.z, 0.7);
  }
  hexagon(-3.5, -12.8, 0.95);
  hexagon(3.2, -13.6, 0.95);
  hexagon(0, -1.2, 0.9);
  // Prayer flags across the room, near the door so they never hide the shop's name.
  const flags = ['#3f7fc4', '#f4efe2', '#d6483b', '#3c9a5f', '#f2b33d'];
  const line = (t: number): V => [left + 0.4 + t * (right - left - 0.8), 4 - 1.2 * t * (1 - t), -3.4 + 0.9 * t];
  for (let i = 0; i < 28; i++) {
    const [a, b] = [line(i / 28), line((i + 1) / 28)];
    branch(a, b, 0.008, 0.008, cream);
    if (i && i < 27) quad([a[0] + 0.05, a[1] - 0.01, a[2]], [b[0] - 0.05, b[1] - 0.01, b[2]], [b[0] - 0.05, b[1] - 0.3, b[2]], [a[0] + 0.05, a[1] - 0.3, a[2]], flags[i % 5]);
  }

  // Bikes on platforms and stages, each before a painted board with its name.
  const colors = { bijuli: lime, aandhi: lilac, jhilke: orange, gaida220: gold } as Record<string, string>;
  const boards = { bijuli: '#23262d', aandhi: '#35208a', jhilke: '#18308f', gaida220: '#17171c' } as Record<string, string>;
  // Letters on the right wall run the other way, for a reader facing it.
  const facing = (s: number, z: number): VillageMesh => (s < 0 ? m : { ...m, box: (x, y, bz, ...rest) => box(x, y, 2 * z - bz, ...rest) });
  for (const d of displays) {
    if (d.kind !== 'bike') continue;
    const s = Math.sign(d.x),
      wall = s < 0 ? left + 0.16 : right - 0.16,
      motor = isMotorbike(d);
    if (motor) roundStage(d.x, d.z);
    else platform(d.x, d.z);
    card(d.x + (motor ? -1.12 : 1.02), d.z + (motor ? 1.3 : 0.66), colors[d.name]);
    box(wall, 1.16, d.z, 0.06, 1.9, 2.75, boards[d.name]);
    for (const y of [1.12, 3.06]) box(wall - s * 0.02, y, d.z, 0.08, 0.06, 2.85, colors[d.name]);
    const { brand, name } = vehicles[d.name],
      model = name.slice(brands[brand].length + 1).toUpperCase();
    letters(facing(s, d.z), model, wall - s * 0.05, 2.38, d.z, model.length > 4 ? 0.069 : 0.1, colors[d.name], 'z');
    letters(facing(s, d.z), brands[brand].toUpperCase(), wall - s * 0.05, 2.04, d.z, 0.032, cream, 'z');
  }
  // The makers' badges between the boards: a black kite and a rhino.
  kite(left + 0.17, 2.35, -6.4);
  rhino(right - 0.3, 2.2, -6.7);

  // By the door: a painted mountain road on the left, helmets on the right.
  mural(left + 0.17, 0.4);
  helmetRack(rack);

  // Counter in carved timber with a brass top, a till, and an old engine on show.
  const { x: cx, z: cz, w, d, h } = counter;
  box(cx, 0, cz, w, h - 0.06, d, timber);
  for (let i = 0; i < 6; i++) {
    const x = cx - w / 2 + 0.32 + i * 0.592;
    box(x, 0.12, cz + d / 2 + 0.01, 0.5, h - 0.28, 0.03, carved);
    box(x, 0.24, cz + d / 2 + 0.03, 0.34, h - 0.52, 0.02, light);
    crown(x, h / 2, cz + d / 2 + 0.04, 0.07, gold);
  }
  box(cx, h - 0.06, cz, w + 0.14, 0.07, d + 0.14, '#d2a04a');
  box(cx - 1.2, h, cz, 0.42, 0.12, 0.36, '#2b2d36');
  box(cx - 1.2, h + 0.12, cz - 0.1, 0.4, 0.28, 0.05, '#2b2d36');
  box(cx - 1.2, h + 0.16, cz - 0.07, 0.34, 0.2, 0.01, '#8fd0c4');
  const ex = cx + 1.05;
  box(ex, h, cz, 0.6, 0.05, 0.4, carved);
  branch([ex - 0.22, h + 0.2, cz], [ex + 0.2, h + 0.2, cz], 0.15, 0.13, '#6b6d76');
  branch([ex - 0.02, h + 0.2, cz + 0.13], [ex - 0.02, h + 0.2, cz + 0.17], 0.11, 0.1, '#c98a3c');
  for (let i = 0; i < 7; i++) box(ex + 0.05, h + 0.33 + i * 0.035, cz, 0.24, 0.016, 0.24, i % 2 ? steel : '#8d939b');
  crown(cx - 0.4, h + 0.09, cz + 0.12, 0.1, '#ffd98a'); // a bell

  // The shop's name on a dark beam, between two carved windows that glow.
  box(-0.1, 3.02, back + 0.2, 3.7, 0.74, 0.12, timber);
  box(-0.1, 3.07, back + 0.27, 3.54, 0.64, 0.03, '#2a1a14');
  letters(m, 'PHATPHATE', -0.1, 3.2, back + 0.3, 0.056, gold);
  carvedWindow(-3.7, 3.0, back + 0.14);
  carvedWindow(3.5, 3.0, back + 0.14);
  // Tyres on pegs behind the counter.
  for (let i = 0; i < 4; i++) hoop(-6 + i * 0.95, 1.5, back + 0.22, 0.38, 0.05, i % 2 ? '#b98149' : dark, 'z');

  workbench(bench, back);
  box(standAt.x, 0, standAt.z, 2.2, 0.012, 1.5, '#33363d');
  repairStand(standAt.x, standAt.z, '#5a35d6');
  for (let i = 0; i < 6; i++) hoop(tyres.x, 0.07 + i * 0.12, tyres.z, 0.38, 0.065, i === 4 ? '#b98149' : dark, 'y');
  // Oil cans and marigolds.
  for (const [i, c] of ['#d6483b', gold, '#2f6f4a'].entries()) box(6.35, i * 0.42, -12.6, 0.62, 0.4, 0.62, c), box(6.35, 0.12 + i * 0.42, -12.27, 0.36, 0.16, 0.02, cream);
  for (const x of [left + 0.75, right - 0.75]) {
    box(x, 0, 1.42, 0.46, 0.42, 0.46, '#b4613c');
    crown(x, 0.78, 1.42, 0.36, '#357a3a');
    for (let i = 0; i < 9; i++) crown(x + 0.27 * Math.sin(i * 2.4), 0.98 + 0.1 * Math.cos(i * 1.7), 1.42 + 0.27 * Math.cos(i * 2.4), 0.085, i % 3 ? '#f79a1f' : '#ffc23d');
  }
  return m.vertices();

  /** A lattice window in the old Newari way, with a warm light behind it. */
  function carvedWindow(x: number, y: number, z: number) {
    box(x, y, z, 2.3, 1.22, 0.08, timber);
    box(x, y + 0.12, z + 0.03, 1.5, 0.96, 0.05, '#ffcf7a');
    for (let i = -7; i <= 7; i++) {
      // Two sets of slanting bars, cut off at the frame.
      for (const s of [-1, 1]) {
        const c = i * 0.17,
          [u0, u1] = [Math.max(-0.75, c - 0.48), Math.min(0.75, c + 0.48)];
        if (u1 > u0) branch([x + u0, y + 0.6 + s * (u0 - c), z + 0.07], [x + u1, y + 0.6 + s * (u1 - c), z + 0.07], 0.018, 0.018, carved);
      }
    }
    for (const s of [-1, 1]) {
      box(x + s * 0.8, y + 0.06, z + 0.07, 0.13, 1.08, 0.1, light);
      box(x + s * 0.97, y + 0.1, z + 0.05, 0.16, 0.98, 0.07, carved);
      quad([x + s * 1.15, y + 1.22, z + 0.06], [x + s * 1.55, y + 1.22, z + 0.06], [x + s * 1.15, y + 0.72, z + 0.06], [x + s * 1.06, y + 0.9, z + 0.06], carved);
    }
    for (const dy of [0, 1.1]) box(x, y + dy, z + 0.08, 2.62, 0.12, 0.14, light);
    for (let i = -6; i <= 6; i++) crown(x + i * 0.19, y + 1.16, z + 0.16, 0.035, gold);
  }
  /** The bicycle maker's badge: a black kite (cheel) gliding, seen from below. */
  function kite(x: number, y: number, z: number) {
    const shape = (points: [number, number][], color: string, off = 0) => {
      for (let i = 1; i < points.length - 1; i++) m.tri(...([points[0], points[i], points[i + 1]].map(([u, v]) => [x + off, y + v, z - u] as V) as [V, V, V]), color);
    };
    for (let i = 0; i < 32; i++) {
      const at = (r: number, k: number): V => [x - 0.004, y + r * Math.cos((k / 32) * tau), z - r * Math.sin((k / 32) * tau)];
      m.tri(at(0, 0), at(0.72, i), at(0.72, i + 1), cream);
      quad(at(0.72, i), at(0.72, i + 1), at(0.78, i + 1), at(0.78, i), '#5a35d6');
    }
    for (const s of [-1, 1]) {
      shape([[0, 0.12], [s * 0.3, 0.3], [s * 0.66, 0.2], [s * 0.6, 0.06], [s * 0.3, 0.06], [0, -0.14]], '#35208a', 0.004);
      for (let k = 0; k < 3; k++) shape([[s * (0.56 - k * 0.09), 0.18], [s * (0.68 - k * 0.12), -0.02 - k * 0.05], [s * (0.48 - k * 0.09), 0.1]], '#5a35d6', 0.006);
      shape([[0, -0.1], [s * 0.2, -0.44], [0, -0.32]], '#35208a', 0.004);
    }
    shape([[-0.09, 0.1], [0, 0.4], [0.09, 0.1], [0, -0.22]], '#5a35d6', 0.008);
    shape([[-0.03, 0.34], [0, 0.46], [0.03, 0.34]], gold, 0.01);
  }
  /** A mountain road painted on the wall beside the door. */
  function mural(x: number, z: number) {
    const at = (u: number, v: number, off = 0): V => [x + off, 1.2 + v, z - u];
    const face = (points: [number, number][], color: string, off: number) => {
      for (let i = 1; i < points.length - 1; i++) m.tri(at(...points[0], off), at(...points[i], off), at(...points[i + 1], off), color);
    };
    box(x - 0.02, 1.14, z, 0.05, 1.82, 2.12, timber);
    face([[-1, 0], [1, 0], [1, 1.7], [-1, 1.7]], '#8cc8e8', 0.01);
    face([[-1, 0.6], [-0.75, 1.1], [-0.5, 0.85], [-0.1, 1.5], [0.25, 0.95], [0.5, 1.25], [1, 0.7], [1, 0.4], [-1, 0.4]], '#7f93b8', 0.012);
    for (const [u, v, w] of [[-0.1, 1.5, 0.19], [0.5, 1.25, 0.12], [-0.75, 1.1, 0.1]]) face([[u, v], [u + w, v - w * 1.35], [u + w * 0.2, v - w * 0.9], [u - w * 0.4, v - w * 1.4], [u - w * 0.85, v - w * 1.35]], '#ffffff', 0.014);
    face([[-1, 0], [1, 0], [1, 0.55], [0.4, 0.72], [-0.2, 0.5], [-1, 0.68]], '#3c8a55', 0.016);
    face([[-1, 0], [1, 0], [1, 0.25], [0.1, 0.42], [-1, 0.3]], '#2d6d45', 0.018);
    face([[-0.55, 0], [0.05, 0], [0.42, 0.26], [0.24, 0.27]], '#4a4650', 0.02);
    face([[0.24, 0.27], [0.42, 0.26], [0.02, 0.5], [-0.04, 0.48]], '#4a4650', 0.02);
    face([[-0.28, 0.02], [-0.22, 0.02], [0.02, 0.15], [-0.02, 0.15]], gold, 0.022);
    crown(x + 0.03, 1.2 + 1.45, z + 0.7, 0.12, '#ffd257');
  }
}

export const phatphateStore: Store = {
  key: 'phatphate',
  title: 'Phatphate',
  kicker: 'ASON · RENT OR BUY A FASTER BIKE',
  exit,
  style: 3,
  bounds,
  spawn: { x: 0, z: -1.2, yaw: Math.PI },
  keeper,
  keeperName: 'SAHUJI · PHATPHATE',
  keeperLook: { outfit: 'Daura', fabric: '#35208a', trim: '#ffbb44', hat: 'Dhaka Topi' },
  displays,
  nearest: nearestBike(displays),
  clear,
  mesh: room,
  hint: 'Bicycles on the left, motorbikes on the right',
  greeting: 'Namaste! These are faster than any bike in Chautari. Rent one for 6 hours, or buy it for good.',
};
