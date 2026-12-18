import { games } from '../data/games';

export type Result = { won: boolean; change?: number; wagered?: number };
export type Completion = Result & { slug: string; solo: boolean; day: string };
export const emptyStats = { played: 0, solo: 0, wins: 0, spent: 0, net: 0, wagered: 0 };
export type Progress = {
  stats: Record<string, typeof emptyStats>;
  day: string;
  today: Record<string, number>;
};
export const initialProgress: Progress = { stats: {}, day: '', today: {} };

export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

export function recordGame(state: Progress, { slug, solo, won, day, change = 0, wagered = 0 }: Completion): Progress {
  const old = state.stats[slug] ?? emptyStats;
  const today = state.day === day ? state.today : {};
  const stats = {
    played: old.played + 1,
    solo: old.solo + Number(solo),
    wins: old.wins + Number(solo && won),
    spent: old.spent + (solo ? Math.max(0, -change) : 0),
    net: old.net + (solo ? change : 0),
    wagered: old.wagered + (solo ? wagered : 0),
  };
  return { day, today: { ...today, [slug]: (today[slug] ?? 0) + 1 }, stats: { ...state.stats, [slug]: stats } };
}

export function questsFor(state: Progress, day: string) {
  const today = day === state.day ? state.today : {};
  const boards = games.filter(game => game.kind === 'Board');
  return [
    { label: 'Play Marriage twice', art: 'marriage', target: 2, count: today.marriage ?? 0 },
    { label: 'Finish a board game', art: 'ludo', target: 1, count: boards.reduce((n, game) => n + (today[game.slug] ?? 0), 0) },
    { label: 'Play three different games', art: 'stats', target: 3, count: Object.keys(today).length },
  ];
}

export function soleLeader(scores: number[]) {
  return scores.slice(1).every(score => score < scores[0]);
}
