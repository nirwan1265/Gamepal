export const levels = ['Easy', 'Medium', 'Hard'] as const;
export type Level = (typeof levels)[number];

const basic = ['Fire', 'Banana', 'Drop'] as const;
const advanced = ['Magic', 'Shadow', 'Thunder', 'Frost'] as const;
const aerial = [...advanced, 'Meteor', 'Tornado'] as const;

export function opponentPower(
  level: Level,
  roll: number,
  sport: 'football',
): (typeof basic)[number] | (typeof advanced)[number] | 'Normal';
export function opponentPower(
  level: Level,
  roll: number,
  sport: 'volleyball',
): (typeof basic)[number] | (typeof aerial)[number] | 'Normal';
export function opponentPower(level: Level, roll: number, sport: 'football' | 'volleyball') {
  if (level === 'Easy') return 'Normal';
  const pool = level === 'Medium' ? basic : sport === 'football' ? advanced : aerial;
  return pool[Math.floor(roll * pool.length)];
}
