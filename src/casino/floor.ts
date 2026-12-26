import { games } from '../data/games';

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
  kind: 'Slots' | 'Electronic' | 'Tables' | 'Gamepal' | 'Bar';
  game?: GameId;
  slug?: string;
};
export const floor: Station[] = [];
function add(
  x: number,
  z: number,
  kind: Station['kind'],
  game: GameId | undefined,
  bank: number,
  number: number,
  slug?: string,
  name?: string,
  yaw = Math.PI,
) {
  floor.push({ x, z, yaw, kind, game, slug, bank, number, name: name ?? (game ? labels[game] : 'Sky Bar') });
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
    if (i < 5) add(x, z, 'Slots', 'slot', i, n + 1, undefined, slots[i].name, yaw);
    else add(x, z, 'Electronic', digital[n], 5, n + 1, undefined, 'Digital · ' + labels[digital[n]], yaw);
  }
}
export const arcadeZ = [10, 24, 40, 56, 69];
export const fountainZ = 14;
const classics = games.filter((g) => g.kind === 'Card');
const cardGames: GameId[] = ['blackjack', 'baccarat', 'holdem', 'three', 'stud', 'pai', 'ultimate'];
// A central roulette gallery, paired crescents and seven five-table salons in each wing.
for (let n = 0; n < 5; n++)
  add(0, 24 + n * 8, 'Tables', 'roulette', 0, n + 1, undefined, undefined, n % 2 ? Math.PI / 2 : -Math.PI / 2);

for (let i = 0; i < cardGames.length + classics.length; i++) {
  const side = i % 2 ? -1 : 1;
  const game = cardGames[i],
    classic = classics[i - cardGames.length];
  const bay = Math.floor(i / 2) - 1;
  const center = { x: side * (bay % 2 ? 26 : 16.4), z: 16 + 8 * bay };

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
    add(
      x,
      z,
      classic ? 'Gamepal' : 'Tables',
      game,
      i + 1,
      n + 1,
      classic?.slug,
      classic?.name.split(' /')[0],
      yaw,
    );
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
      undefined,
      Math.PI + side * 0.52,
    ),
  );
}
export const barZ = 77;
add(0, barZ, 'Bar', undefined, 0, 1);
export const skyBar = floor[floor.length - 1];
export const drinks = ['Lotus cocktail', 'Lime soda', 'House red'] as const;

export function serverAt(i: number, t: number) {
  const phase = t * 0.061 + i * 2.1;
  const side = i === 1 ? 1 : -1;
  const z = 40 + 30 * Math.sin(phase);
  const serving = Math.max(0, 1 - Math.abs(z - (21 + 9 * Math.round((z - 21) / 9))) / 2.6);
  const x = side * ((i === 2 ? 3 : 3.6) + 0.48 * serving);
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
const obstacles = floor.map((s) => ({ ...s, c: Math.cos(s.yaw), v: Math.sin(s.yaw) }));
export function clear(x: number, z: number) {
  if (
    Math.abs(x) > 31 ||
    z < 0.6 ||
    z > barZ - 1.3 ||
    (Math.abs(z - 3) < 0.65 && Math.abs(Math.abs(x) - 2.58) < 0.7) ||
    x * x + (z - fountainZ) ** 2 < 2.58 ** 2 ||
    (Math.abs(Math.abs(x) - 9.65) < 1.02 && arcadeZ.some((h) => Math.abs(z - h) < 1.04)) ||
    (Math.abs(Math.abs(x) - 7.6) < 0.9 && Math.abs(z - 2) < 1.7)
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
  s.kind === 'Bar' ? s.name : s.name + ' · ' + (machine(s) ? 'Machine ' : 'Table ') + s.number;
export const groups = Array.from(new Set(floor.map((s) => s.name)), (name) =>
  floor.filter((s) => s.name === name),
);
