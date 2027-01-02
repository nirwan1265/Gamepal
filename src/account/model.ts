import { characterKey } from '../character/catalog';
import type { ChessGame, ChessMove } from '../games/chess/engine';
import { gameXP, type Progress } from '../arcade/progress';

export const profileKey = 'gamepal.profile.v1';
export const saveKeys = [
  characterKey,
  profileKey,
  'gamepal.progress.v1',
  'gamepal.wallet.v1',
  'gamepal.avatars.seats.v1',
  'gamepal.table.design',
  'gamepal.table.dealer',
  'gamepal.table.background',
  'gamepal.table.cardSize',
  'gamepal.ludo.look.v1',
  'gamepal.tutorial.v1',
];
export type Snapshot = Record<string, string>;
export type Save = { id: string; revision: number; data: Snapshot };
export type Profile = { name: string; country: string; guestId: string };
export type Match = { id: string; white: string; game: ChessGame; ply: number };
export type Friend = {
  id: string;
  name: string;
  wins: number;
  request?: string;
  invite?: string;
  match?: Match;
};
export type SocialAction = 'request' | 'accept' | 'remove' | 'invite' | 'join' | 'decline' | 'move';
export type Action = {
  action: SocialAction;
  other: string;
  move?: ChessMove;
  matchId?: string;
  ply?: number;
};
export type AccountRequest =
  | Action
  | { action: 'open'; data: Snapshot }
  | ({ action: 'save' } & Save)
  | { action: 'load' }
  | { action: 'delete' }
  | { action: 'visitFarm'; other:string }
  | { action: 'friends' };
export function profileName(data: Snapshot) {
  try {
    const name = JSON.parse(data[profileKey]).name;
    if (typeof name === 'string' && name.trim()) return name.trim().slice(0, 20);
  } catch {
    /* Older guests have no profile. */
  }
  return 'Player';
}
export function totals(progress: Progress, farmXP=0) {
  let xp=(progress.timeXP??0)+farmXP;
  let played = 0,
    wins = 0,
    solo = 0,
    favorite = '',
    most = 0;
  for (const [slug, stats] of Object.entries(progress.stats)) {
    xp+=gameXP(slug)*stats.played;
    played += stats.played;
    wins += stats.wins;
    solo += stats.solo;
    if (stats.played > most) {
      most = stats.played;
      favorite = slug;
    }
  }
  xp += 15 * wins;
  return {
    played,
    wins,
    solo,
    favorite,
    xp,
    level: 1 + Math.floor(xp / 100),
    rate: solo ? Math.round((100 * wins) / solo) : 0,
  };
}
