import { starter, readTraining, skillKeys, reward, type Training } from './training';
import { games } from '../data/games';

export type Result = { won: boolean; seconds?: number; change?: number; wagered?: number };
export type Completion = Result & { slug: string; solo: boolean; day: string };
export const emptyStats = { played: 0, solo: 0, wins: 0, spent: 0, net: 0, wagered: 0 };
export type Progress = {
  started?: string;
  estimatedStart?: boolean;
  metres?: number;
  spearBook?: import('../lounge/fishing').CatchBook;
  villageFriends?: string[];
  featuredFish?: number;
  timeXP?: number;
  training: Training;
  creditedStars?: number;
  stats: Record<string, typeof emptyStats>;
  questCash: number;
  week: string;
  weekly: Record<string, number>;
  day: string;
  today: Record<string, number>;
};
export const initialProgress: Progress = { training: starter, stats: {}, questCash: 0, week: '', weekly: {}, day: '', today: {} };

export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

export function recordGame(state: Progress, { slug, solo, won, day, seconds, change = 0, wagered = 0 }: Completion): Progress {
  const old = state.stats[slug] ?? emptyStats;
  const today = state.day === day ? state.today : {};
  const week = weekStart(day);
  const weekly = state.week === week ? state.weekly : {};
  const stats = {
    played: old.played + 1,
    solo: old.solo + Number(solo),
    wins: old.wins + Number(solo && won),
    spent: old.spent + (solo ? Math.max(0, -change) : 0),
    net: old.net + (solo ? change : 0),
    wagered: old.wagered + (solo ? wagered : 0),
  };
  const sports = solo && (slug === 'volleyball' || slug === 'table-tennis' || slug === 'football');
  const next = {
    ...state,
    timeXP: (state.timeXP??0) + (slug==='football' ? footballBonus(seconds) : 0),
    training: sports ? { ...state.training, stars: state.training.stars + reward(won) } : state.training,
    day, today: { ...today, [slug]: (today[slug] ?? 0) + 1 },
    week, weekly: { ...weekly, [slug]: (weekly[slug] ?? 0) + 1 },
    stats: { ...state.stats, [slug]: stats }, questCash: state.questCash,
  };
  // Counts and awards persist together. Only crossing a target earns cash.
  next.questCash += earned(next, day) - earned(state, day);
  return next;
}

function weekStart(day: string) {
  if (!day) return '';
  const [year, month, date] = day.split('-').map(Number);
  const monday = new Date(year, month - 1, date, 12);
  monday.setDate(date - (monday.getDay() + 6) % 7);
  return localDay(monday);
}

export type Period = 'Daily' | 'Weekly';
const boards = games.filter(game => game.kind === 'Board');

export function questsFor(state: Progress, day: string, period: Period = 'Daily') {
  const weekly = period === 'Weekly';
  const counts = weekly ? (state.week === weekStart(day) ? state.weekly : {}) : (day === state.day ? state.today : {});
  const boardCount = boards.reduce((n, game) => n + (counts[game.slug] ?? 0), 0);
  const different = Object.keys(counts).length;
  return weekly ? [
    { label: 'Finish 15 games', art: 'quests', target: 15, count: Object.values(counts).reduce((a, b) => a + b, 0), reward: 8 },
    { label: 'Finish 5 board games', art: 'chess', target: 5, count: boardCount, reward: 5 },
    { label: 'Play 6 different games', art: 'stats', target: 6, count: different, reward: 6 },
  ] : [
    { label: 'Play a round of Marriage', art: 'marriage', target: 1, count: counts.marriage ?? 0, reward: 1 },
    { label: 'Finish a board game', art: 'ludo', target: 1, count: boardCount, reward: 1 },
    { label: 'Play 2 different games', art: 'stats', target: 2, count: different, reward: 2 },
  ];
}

function earned(state: Progress, day: string) {
  return [...questsFor(state, day), ...questsFor(state, day, 'Weekly')]
    .reduce((sum, q) => sum + (q.count >= q.target ? q.reward : 0), 0);
}

// Older saves have only the most recent day's counts.
export function restoreProgress(saved: Progress | null, day: string): Progress {
  if (!saved?.stats || !saved.today) return initialProgress;
  const training = readTraining(saved.training);
  const current = saved.training;
  if (current?.stars !== training.stars || skillKeys.some(key => current.ratings?.[key] !== training.ratings[key])) {
    saved = { ...saved, training };
  }
  if (saved.questCash !== undefined) return saved;
  const upgraded = { ...saved, week: weekStart(saved.day), weekly: saved.today };
  return { ...upgraded, questCash: earned(upgraded, day) };
}

export function soleLeader(scores: number[]) {
  return scores.slice(1).every(score => score < scores[0]);
}

export function creditStars(state: Progress, purchased: number): Progress {
  const delta = purchased - (state.creditedStars ?? 0);
  if (delta <= 0) return state;
  return { ...state, creditedStars: purchased, training: { ...state.training, stars: state.training.stars + delta } };
}

// Chautari XP v1, based on typical completion length. Football also has a selectable timer.
const baseXP:Record<string,number>={
  marriage:45, 'call-break':50, 'twenty-nine':40, flash:10, joker:15,
  kitti:15, 'in-between':15, dhumbal:20, jutpatti:10, chess:35,
  baghchal:25, ludo:30, carrom:30, 'snakes-and-ladders':20,
  football:10, volleyball:15, 'table-tennis':10,
};
export const gameXP=(slug:string)=>baseXP[slug]??10;
export function footballBonus(seconds=90){
  return seconds===420?25:seconds===300?15:seconds===180?5:0;
}
