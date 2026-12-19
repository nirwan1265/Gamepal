// Outdoor matches share stars. These abilities only alter the human volleyball player.
export const skills = {
  power: ['Power', 'Power Spike', 'Hit faster spikes with less hang time.'],
  jump: ['Jump', 'Jump Serve', 'Jump higher and drive jump serves faster.'],
  speed: ['Speed', 'Flying Save', 'Run faster and cover more ground diving.'],
  blocking: ['Blocking', 'Iron Block', 'Reach higher and wider at the net.'],
  receiving: ['Receiving', 'Precision Set', 'Widen the pass window and place sets closer to your partner.'],
  serving: ['Serving', 'Curve Serve', 'Bend angled float serves farther before they land.'],
} as const;
export type Skill = keyof typeof skills;
export const skillKeys = Object.keys(skills) as Skill[];
export const baseline = { power: 50, jump: 50, speed: 50, blocking: 50, receiving: 50, serving: 50 };
export type Ratings = typeof baseline;
export const starter = { stars: 0, ratings: baseline };
export type Training = typeof starter;
export const starPacks = [
  { usd: 1, stars: 100 },
  { usd: 5, stars: 550 },
  { usd: 10, stars: 1200 },
  { usd: 25, stars: 3250 },
];
export const reward = (won: boolean) => (won ? 25 : 10);
export const cost = (level: number) => 100 + Math.max(0, level - 50) * 10;
export const tier = (level: number) =>
  level === 100
    ? 'Elite'
    : level >= 85
      ? 'Expert'
      : level >= 70
        ? 'Advanced'
        : level >= 60
          ? 'Skilled'
          : level >= 50
            ? 'Average'
            : 'Rookie';
export function readTraining(saved?: Training) {
  const ratings = { ...baseline };
  for (const key of skillKeys) {
    const value = saved?.ratings?.[key];
    if (value && Number.isInteger(value) && value >= 1 && value <= 100) ratings[key] = value;
  }
  return { ratings, stars: saved && Number.isSafeInteger(saved.stars) && saved.stars >= 0 ? saved.stars : 0 };
}
export function upgrade(state: Training, key: Skill) {
  const level = state.ratings[key];
  if (level >= 100 || state.stars < cost(level)) return state;
  return { stars: state.stars - cost(level), ratings: { ...state.ratings, [key]: level + 1 } };
}
