import type { MarriageCard } from './deck';
import type { Player } from './engine';
import { getMaalRole } from './rules';

export type SettlementPlayer = {
  id: number;
  name: string;
  balance: number;
  hasSeenMaal: boolean;
  maalPoints: number;
  breakdown: MaalBreakdownItem[];
};

export type MaalBreakdownItem = { key: string; label: string; count: number; points: number };
export type MaalScore = { total: number; items: MaalBreakdownItem[] };

export const DUBLI_WIN_BONUS = 5;

export type SettlementRow = SettlementPlayer & {
  maalExchangePoints: number;
  winPoints: number;
  dubliPoints: number;
  change: number;
  closingBalance: number;
};

export function scorePlayerMaal(player: Player, tiplu: MarriageCard, hand = player.hand): MaalScore {
  const cards = [...hand, ...player.openingGroups.flatMap(group => group.cards), ...player.finalGroups.flatMap(group => group.cards), ...(player.dublis ?? []).flat()];
  const openingMarriages = tiplu.rank === 'A' ? 0 : player.openingGroups.filter(group => {
    if (group.kind !== 'pure-sequence' || group.formedAfterMaal) return false;
    const roles = new Set(group.cards.map(card => getMaalRole(card, tiplu)));
    return roles.has('jhiplu') && roles.has('tiplu') && roles.has('poplu');
  }).length;
  return scoreMaalBreakdown(cards, tiplu, player.openingGroups.filter(group => group.isInitialTunnella).length, openingMarriages);
}

export function scoreMaal(cards: MarriageCard[], tiplu: MarriageCard): number {
  return scoreMaalBreakdown(cards, tiplu, 0).total;
}

export function scoreMaalBreakdown(cards: MarriageCard[], tiplu: MarriageCard, initialTunnellaCount: number, openingMarriages = 0): MaalScore {
  const counts = { tiplu: 0, jhiplu: 0, poplu: 0, alter: 0, ordinaryJoker: 0 };

  for (const card of cards) {
    const role = getMaalRole(card, tiplu);
    if (role === 'tiplu' || role === 'jhiplu' || role === 'poplu' || role === 'alter') counts[role] += 1;
    if (role === 'ordinary-joker') counts.ordinaryJoker += 1;
  }

  const marriages = Math.min(counts.tiplu, counts.jhiplu, counts.poplu);
  counts.tiplu -= marriages;
  counts.jhiplu -= marriages;
  counts.poplu -= marriages;
  const laterMarriages = marriages - openingMarriages;

  const items: MaalBreakdownItem[] = [
    { key: 'opening-marriage', label: 'Opening Marriage', count: openingMarriages, points: 15 * openingMarriages + (openingMarriages >= 2 ? 5 : 0) },
    { key: 'marriage', label: 'Marriage', count: laterMarriages, points: 10 * laterMarriages + (laterMarriages >= 2 ? 10 : 0) },
    { key: 'tiplu', label: 'Tiplu', count: counts.tiplu, points: tipluPoints(counts.tiplu) },
    { key: 'jhiplu', label: 'Jhiplu', count: counts.jhiplu, points: sideMaalPoints(counts.jhiplu) },
    { key: 'poplu', label: 'Poplu', count: counts.poplu, points: sideMaalPoints(counts.poplu) },
    { key: 'alter', label: 'Alter', count: counts.alter, points: alterPoints(counts.alter) },
    { key: 'tunnella', label: 'Opening tunnella', count: initialTunnellaCount, points: tunnellaPoints(initialTunnellaCount) },
    { key: 'joker', label: 'Ordinary joker', count: counts.ordinaryJoker, points: 0 },
  ].filter((item) => item.count > 0);

  return { total: items.reduce((total, item) => total + item.points, 0), items };
}

export function settleRound(players: SettlementPlayer[], winnerId: number, dollarsPerPoint: number, dubliBonus = 0): SettlementRow[] {
  const playerCount = players.length;
  const totalMaal = players.reduce((total, player) => total + player.maalPoints, 0);
  const opponents = players.filter(player => player.id !== winnerId);
  const winnerPayment = (player: SettlementPlayer) => player.hasSeenMaal ? 3 : 10;
  const totalWinPoints = opponents.reduce((total, player) => total + winnerPayment(player), 0);

  return players.map((player) => {
    const won = player.id === winnerId;
    const maalExchangePoints = playerCount * player.maalPoints - totalMaal;
    const winPoints = won ? totalWinPoints : -winnerPayment(player);
    const dubliPoints = won ? dubliBonus * opponents.length : 0 - dubliBonus;
    const change = (maalExchangePoints + winPoints + dubliPoints) * dollarsPerPoint;
    return { ...player, maalExchangePoints, winPoints, dubliPoints, change, closingBalance: player.balance + change };
  });
}

function tipluPoints(count: number): number {
  if (count >= 2) return 7 + (count - 2) * 3;
  return count * 3;
}

function sideMaalPoints(count: number): number {
  if (count >= 3) return 10 + (count - 3) * 2;
  if (count === 2) return 5;
  return count * 2;
}

function alterPoints(count: number): number {
  if (count >= 3) return 25 + (count - 3) * 5;
  if (count === 2) return 15;
  return count * 5;
}

function tunnellaPoints(count: number): number {
  if (count >= 3) return 25 + (count - 3) * 5;
  if (count === 2) return 15;
  return count * 5;
}
