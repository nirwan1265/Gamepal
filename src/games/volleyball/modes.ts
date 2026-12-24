// Gamepal local formats. Tournament opponents play seeded knockout fixtures off court.
export const venues = [
  'Himalayan Valley',
  'Mustang School',
  'Swayambhu Rooftop',
  'Chitwan Riverside',
  'Dasharath Nights',
  'Indoor Arena',
  'Basantapur Square',
] as const;
export const formats = ['Quick Match', 'Training', 'Tournament'] as const;
export const drills = ['Serve', 'Set', 'Spike', 'Block'] as const;
export const difficulties = {
  Easy: { delay: 0.15, error: 1.65, anticipate: 0, block: 0.06, aim: 0.05 },
  Medium: { delay: 0, error: 1, anticipate: 0.38, block: 0.18, aim: 0.33 },
  Hard: { delay: -0.08, error: 0.58, anticipate: 0.78, block: 0.34, aim: 0.72 },
};
export type Options = {
  format: (typeof formats)[number];
  venue: (typeof venues)[number];
  difficulty: keyof typeof difficulties;
  drill: (typeof drills)[number];
  minutes?: 0 | 3 | 5 | 7;
  points: 5 | 10 | 15 | 25;
  teams: 8 | 16;
  ghost: boolean;
};
export const defaults: Options = {
  format: 'Quick Match',
  venue: venues[0],
  difficulty: 'Medium',
  drill: 'Spike',
  points: 5,
  teams: 8,
  ghost: false,
};
const teams = [
  'Blue',
  'Mustang',
  'Lalitpur',
  'Pokhara',
  'Kathmandu',
  'Biratnagar',
  'Dharan',
  'Chitwan',
  'Janakpur',
  'Gorkha',
  'Bhaktapur',
  'Lumbini',
  'Butwal',
  'Ilam',
  'Damak',
  'Jumla',
];
export type Cup = { field: string[]; seed: number; history: string[][] };
export function drawCup(size: 8 | 16, seed: number): Cup {
  const field = teams.slice(0, size);
  for (let i = size - 1; i > 1; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = 1 + Math.floor((seed / 4294967296) * i);
    [field[i], field[j]] = [field[j], field[i]];
  }
  return { field, seed, history: [] };
}
export function nextRound(cup: Cup, won: boolean): Cup {
  let { field, seed } = cup;
  if (field.length < 2) return cup;
  const winners = [field[won ? 0 : 1]];
  for (let i = 2; i < field.length; i += 2) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    winners.push(field[i + (seed >>> 31)]);
  }
  return { field: winners, seed, history: [...cup.history, field] };
}
export function stage(cup: Cup) {
  return cup.field.length === 16
    ? 'Round of 16'
    : cup.field.length === 8
      ? 'Quarterfinal'
      : cup.field.length === 4
        ? 'Semifinal'
        : 'Final';
}
