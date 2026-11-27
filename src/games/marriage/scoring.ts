import type { MarriageCard } from './deck';
import { getMaalRole } from './rules';

export type SettlementPlayer = {
  id: number;
  name: string;
  balance: number;
  hasSeenMaal: boolean;
  maalPoints: number;
};

export type SettlementRow = SettlementPlayer & {
  change: number;
  closingBalance: number;
};

export function scoreMaal(cards: MarriageCard[], tiplu: MarriageCard): number {
  const counts = { tiplu: 0, jhiplu: 0, poplu: 0 };

  for (const card of cards) {
    const role = getMaalRole(card, tiplu);
    if (role === 'tiplu' || role === 'jhiplu' || role === 'poplu') counts[role] += 1;
  }

  const marriages = Math.min(counts.tiplu, counts.jhiplu, counts.poplu);
  counts.tiplu -= marriages;
  counts.jhiplu -= marriages;
  counts.poplu -= marriages;

  const marriagePoints = marriages >= 2 ? 30 + (marriages - 2) * 10 : marriages * 10;
  return marriagePoints + tipluPoints(counts.tiplu) + sideMaalPoints(counts.jhiplu) + sideMaalPoints(counts.poplu);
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
