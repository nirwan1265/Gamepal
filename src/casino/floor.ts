import { barGroup } from '../lounge/barGuests';
import type { Exit } from '../world/exitDoor';

export const slots = [
  {
    name: 'Ruby Seven',
    light: '#ff4569',
    paint: '#8a103c',
    icons: ['seven', 'cherry', 'diamond', 'star', 'plum', 'bell'],
    width: 3,
    lines: 1,
  },
  {
    name: 'Sky Diamond',
    light: '#43dfff',
    paint: '#164095',
    icons: ['diamond', 'shoe', 'bell', 'plum', 'star', 'cherry'],
    width: 4,
    lines: 1,
  },
  {
    name: 'Golden Peak',
    light: '#ffb12e',
    paint: '#984012',
    icons: ['peak', 'diamond', 'crown', 'bell', 'seven', 'star'],
    width: 3,
    lines: 3,
  },
  {
    name: 'Lotus Wild',
    light: '#f27aff',
    paint: '#571aa3',
    icons: ['wild', 'cherry', 'diamond', 'seven', 'plum', 'star'],
    width: 5,
    lines: 1,
  },
  {
    name: 'Jade Star',
    light: '#30ffd2',
    paint: '#086256',
    icons: ['star', 'plum', 'diamond', 'cherry', 'seven', 'shoe'],
    width: 5,
    lines: 3,
  },
] as const;
export const labels = {
  blackjack: 'Blackjack',
  baccarat: 'Baccarat',
  three: 'Three Card Poker',
  stud: 'Caribbean Stud',
  holdem: 'Texas Hold’em',
  ultimate: 'Ultimate Hold’em',
  pai: 'Pai Gow Poker',
  roulette: 'Roulette',
  craps: 'Craps',
  sic: 'Sic Bo',
  keno: 'Keno',
  wheel: 'Big Six',
  video: 'Video Poker',
  slot: 'Slots',
};
export type GameId = keyof typeof labels;
export type Point = { x: number; z: number };
export type Station = Point & {
  name: string;
  number: number;
  bank: number;
  yaw: number;
  kind: 'Slots' | 'Electronic' | 'Tables' | 'Lobby' | 'Bar';
  game?: GameId;
};
export const floor: Station[] = [];
function add(
  x: number,
  z: number,
  kind: Station['kind'],
  game: GameId | undefined,
  bank: number,
  number: number,

  name?: string,
  yaw = Math.PI,
) {
  floor.push({ x, z, yaw, kind, game, bank, number, name: name ?? (game ? labels[game] : 'Sky Bar') });
}

// The visitor faces +Z from the foyer. Each cabinet faces the inside of a shallow arc.
const digital = ['video', 'video', 'roulette', 'blackjack', 'craps', 'video'] as const;
for (let i = 0; i < 6; i++) {
  const side = i % 2 ? -1 : 1;
  const center = i < 2 ? 9.6 : i < 4 ? 24 : 14.5;
  for (let n = 0; n < 6; n++) {
    const theta = (n - 2.5) * 0.166;
    const x = side * (center + 12.6 * Math.sin(theta));
    const z = (i < 2 ? 7.6 : i < 4 ? 8.8 : 73) - 12.6 * (1 - Math.cos(theta));
    const yaw = Math.PI + side * theta;
    if (i < 5) add(x, z, 'Slots', 'slot', i, n + 1, slots[i].name, yaw);
    else add(x, z, 'Electronic', digital[n], 5, n + 1, 'Digital · ' + labels[digital[n]], yaw);
  }
}
export const arcadeZ = [10, 24, 40, 56, 69];
export const fountainZ = 14;
export const chandelierZ = 70.5;

const cardGames: GameId[] = ['blackjack', 'baccarat', 'holdem', 'three', 'stud', 'pai', 'ultimate'];
// Roulette faces into the hall from the free bays between the card salons.
for (let n = 0; n < 5; n++) {
  const side = n % 2 ? 1 : -1;
  add(
    side * 16.4,
    29 + Math.floor(n / 2) * 7,
    'Tables',
    'roulette',
    0,
    n + 1,
    undefined,
    (-side * Math.PI) / 2,
  );
}

for (let i = 0; i < cardGames.length; i++) {
  const side = i % 2 ? -1 : 1;
  const game = cardGames[i];
  const bay = Math.floor(i / 2) - 1;
  const center = { x: side * (bay % 2 ? 26 : 16.4), z: 18 + 16 * bay };

  for (let n = 0; n < 5; n++) {
    let x: number, z: number, yaw: number;
    if (bay === -1) {
      x = side * (7.25 - 0.14 * (n - 2) ** 2);
      z = 21 + n * 9;
      yaw = -side * (Math.PI / 2 + (2 - n) * 0.32);
    } else {
      const angle = (n * 2 * Math.PI) / 5;
      x = center.x + side * Math.sin(angle) * 4.1;
      z = center.z + Math.cos(angle) * 4.1;
      yaw = Math.PI + side * angle;
    }
    add(x, z, 'Tables', game, i + 1, n + 1, undefined, yaw);
  }
}
for (const side of [-1, 1]) {
  (side < 0 ? (['craps', 'sic', 'craps'] as const) : (['wheel', 'keno', 'sic'] as const)).forEach((game, n) =>
    add(
      side * [7.25, 26, 27][n],
      [64, 66, 73][n],
      'Tables',
      game,
      17 + n,
      game === 'sic' ? Number(side > 0) + 1 : n === 2 ? 2 : 1,
      undefined,
      Math.PI + side * 0.52,
    ),
  );
}
export const barZ = 77;
export const skyGuests = barGroup(barZ - 1.45, -1);
add(0, barZ, 'Bar', undefined, 0, 1);
export const skyBar = floor[floor.length - 1];
export const drinks = ['Lotus cocktail', 'Lime soda', 'House red'] as const;

// +X is on the visitor’s left when facing into the hall.
export const deskX = [4.85, 6.38, 7.91, 9.44, 10.97];
add(deskX[0], 0, 'Lobby', undefined, 0, 1, 'Reception', 0);
export const reception = floor[floor.length - 1];
add(-deskX[0], 0, 'Lobby', undefined, 0, 1, 'Chip exchange', 0);
export const cashier = floor[floor.length - 1];

export const prizeX = 16.4,
  prizeZ = 63;
export const prizeGuards = [
  { x: prizeX - 2.94, z: prizeZ - 1.46, yaw: Math.PI + 0.36 },
  { x: prizeX + 2.94, z: prizeZ - 1.46, yaw: Math.PI - 0.36 },
  { x: prizeX + 0.85, z: prizeZ + 3.1, yaw: 0.28 },
];
export const prizeView = { x: prizeX - 2.15, z: prizeZ - 4.18, angle: Math.PI + 0.09, yaw: 0.25, tilt: 0.47 };
export const aisleWidth = (z: number) => 4.25 * Math.max(0, Math.min(1, (6 - Math.abs(z - fountainZ)) / 3));

export function serverAt(i: number, t: number) {
  const phase = t * 0.061 + i * 2.1;
  const side = i === 1 ? 1 : -1;
  const z = 40 + 30 * Math.sin(phase);
  const serving = Math.max(0, 1 - Math.abs(z - (21 + 9 * Math.round((z - 21) / 9))) / 2.6);
  const x = side * Math.max(aisleWidth(z), (i === 2 ? 3 : 3.6) + 0.48 * serving);
  const face = (Math.cos(phase) > 0 ? 0 : Math.PI) * (1 - serving) + side * Math.PI * 0.5 * serving;
  return { x, z, face };
}
export const machine = (s: Station) => s.kind === 'Slots' || s.kind === 'Electronic';
export function local(s: Station, across: number, forward: number) {
  const c = Math.cos(s.yaw),
    v = Math.sin(s.yaw);
  return { x: s.x + across * c + forward * v, z: s.z - across * v + forward * c };
}
export const approach = (s: Station) => local(s, 0, machine(s) ? 1.88 : 2.35);
export const spawn = { x: 0, z: 1.5 };
export const guards = [-2.58, 2.58];
const obstacles = floor
  .filter((s) => s.kind !== 'Lobby')
  .map((s) => ({ ...s, c: Math.cos(s.yaw), v: Math.sin(s.yaw) }));
// The big front doors to Durbar Marg.
export const exit = { z: -4.05, side: -1, to: 'Durbar Marg', size: 1.6 } satisfies Exit;
const inDoorway = (x: number) => Math.abs(x) <= 2.5;

export function clear(x: number, z: number) {
  if (
    Math.abs(x) > 31 ||
    z < (inDoorway(x) ? -3.4 : 0.6) ||
    z > barZ - 1.3 ||
    (z > barZ - 2.4 && skyGuests.some((g) => Math.hypot(g.x - x, g.z - z) < 0.61)) ||
    (Math.abs(z - 3) < 0.65 && Math.abs(Math.abs(x) - 2.58) < 0.7) ||
    (x - prizeX) ** 2 + (z - prizeZ) ** 2 < 3.04 ** 2 ||
    prizeGuards.some((g) => (x - g.x) ** 2 + (z - g.z) ** 2 < 0.64 ** 2) ||
    x * x + (z - fountainZ) ** 2 < 2.58 ** 2 ||
    (Math.abs(Math.abs(x) - 9.65) < 1.02 && arcadeZ.some((h) => Math.abs(z - h) < 1.04)) ||
    (z < 0.83 && Math.abs(x) > 3.66 && Math.abs(x) < 12.18) ||
    (x > 5.8 && x < 11.52 && Math.abs(z - 1.19) < 0.62)
  )
    return false;
  return !obstacles.some((s) => {
    const dz = z - s.z;
    if (Math.abs(dz) > 3) return false;
    const dx = x - s.x;
    if (s.kind === 'Bar') return Math.abs(x) < 8.7 && Math.abs(dz) < 1.03;
    const u = dx * s.c - dz * s.v,
      v = dx * s.v + dz * s.c;
    if (machine(s)) return Math.abs(u) < 1.07 && v < 1.62 && v > -0.89;
    // Rounded corners leave a passage between the chairs in a salon.
    return (u / 2.18) ** 2 + (v / 1.97) ** 2 < 1 || (Math.abs(u) < 1.54 && v > 0 && v < 1.55);
  });
}
export function nearby(p: Point) {
  let nearest: Station | undefined,
    dist = Infinity;
  for (const s of floor) {
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    if (d < dist && d < (machine(s) ? 2.68 : 3.29)) {
      nearest = s;
      dist = d;
    }
  }
  return nearest;
}
export const stationLabel = (s: Station) =>
  s.kind === 'Bar' || s.kind === 'Lobby'
    ? s.name
    : s.name + ' · ' + (machine(s) ? 'Machine ' : 'Table ') + s.number;
export const groups = Array.from(new Set(floor.map((s) => s.name)), (name) =>
  floor.filter((s) => s.name === name),
);
