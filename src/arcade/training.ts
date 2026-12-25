// Outdoor matches share stars but each sport trains independently.
const volleyballSkills = {
  power: ['Power', 'Power Spike', 'Hit faster spikes with less hang time.'],
  jump: ['Jump', 'Jump Serve', 'Jump higher and drive jump serves faster.'],
  speed: ['Speed', 'Flying Save', 'Run faster and cover more ground diving.'],
  blocking: ['Blocking', 'Iron Block', 'Reach higher and wider at the net.'],
  receiving: ['Receiving', 'Precision Set', 'Widen the pass window and place sets closer to your partner.'],
  serving: ['Serving', 'Curve Serve', 'Bend angled float serves farther before they land.'],
} as const;
const footballSkills = {
  control: [
    'Ball control',
    'Close dribble',
    'Take shorter touches at speed and keep the ball closer when turning.',
  ],
  tackling: [
    'Tackling',
    'Tackle reach',
    'Reach farther with your leading boot on tackles and slides. Tackling from behind is still a foul.',
  ],
  passing: [
    'Passing',
    'Through balls',
    'Lead runners more accurately and reduce overhit ground and lofted through balls.',
  ],
  pace: ['Speed', 'Running speed', 'Run faster with or without the ball. Sprinting improves more than jogging.'],
  slideDistance: ['Slide distance', 'Slide distance', 'Travel farther on a slide tackle. Standing tackles stay short.'],
  shotPower: ['Shot power', 'Shot power', 'Drive shots, volleys and headers faster without changing your aim.'],
  finishing: ['Shot accuracy', 'Shot accuracy', 'Reduce shot error, especially from long range.'],
  endurance: ['Stamina', 'Endurance', 'Sprint longer before you need to rest.'],
} as const;
export const skills = { ...volleyballSkills, ...footballSkills };
export const footballKeys = Object.keys(footballSkills) as (keyof typeof footballSkills)[];
export const volleyballKeys = Object.keys(volleyballSkills) as (keyof typeof volleyballSkills)[];
export type Skill = keyof typeof skills;
export const skillKeys = Object.keys(skills) as Skill[];
export type Ratings = Record<Skill, number>;
export const baseline = Object.fromEntries(skillKeys.map((key) => [key, 50])) as Ratings;
export const starter = { stars: 0, ratings: baseline };
export type Training = typeof starter;
export const starPacks = [1, 5, 10, 25, 50, 100].map((usd) => ({ usd, stars: usd * 25 }));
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
