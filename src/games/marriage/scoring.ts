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

export type SettlementRow = SettlementPlayer & {
  change: number;
  closingBalance: number;
};

export function scorePlayerMaal(player: Player, tiplu: MarriageCard, hand = player.hand): MaalScore {
  const cards = [...hand, ...player.openingGroups.flatMap(group => group.cards), ...player.finalGroups.flatMap(group => group.cards)];
  return scoreMaalBreakdown(cards, tiplu, player.openingGroups.filter(group => group.isInitialTunnella).length);
}

export function scoreMaal(cards: MarriageCard[], tiplu: MarriageCard): number {
  return scoreMaalBreakdown(cards, tiplu, 0).total;
}

export function scoreMaalBreakdown(cards: MarriageCard[], tiplu: MarriageCard, initialTunnellaCount: number): MaalScore {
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

  const items: MaalBreakdownItem[] = [
    { key: 'marriage', label: 'Marriage', count: marriages, points: marriages >= 2 ? 30 + (marriages - 2) * 10 : marriages * 10 },
    { key: 'tiplu', label: 'Tiplu', count: counts.tiplu, points: tipluPoints(counts.tiplu) },
    { key: 'jhiplu', label: 'Jhiplu', count: counts.jhiplu, points: sideMaalPoints(counts.jhiplu) },
    { key: 'poplu', label: 'Poplu', count: counts.poplu, points: sideMaalPoints(counts.poplu) },
    { key: 'alter', label: 'Alter', count: counts.alter, points: alterPoints(counts.alter) },
    { key: 'tunnella', label: 'Opening tunnella', count: initialTunnellaCount, points: tunnellaPoints(initialTunnellaCount) },
    { key: 'joker', label: 'Ordinary joker', count: counts.ordinaryJoker, points: 0 },
  ].filter((item) => item.count > 0);

  return { total: items.reduce((total, item) => total + item.points, 0), items };
}

export function settleRound(players: SettlementPlayer[], winnerId: number, dollarsPerPoint: number): SettlementRow[] {
  const playerCount = players.length;
  const totalMaal = players.reduce((total, player) => total + player.maalPoints, 0);
  const changes = new Map(players.map((player) => [player.id, 0]));

  for (const player of players) {
    if (player.id === winnerId) continue;
    const winnerBonus = player.hasSeenMaal ? 3 : 10;
    const paymentPoints = totalMaal + winnerBonus - playerCount * player.maalPoints;
    const payment = paymentPoints * dollarsPerPoint;
    changes.set(player.id, -payment);
    changes.set(winnerId, (changes.get(winnerId) ?? 0) + payment);
  }

  return players.map((player) => {
    const change = changes.get(player.id) ?? 0;
    return { ...player, change, closingBalance: player.balance + change };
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
