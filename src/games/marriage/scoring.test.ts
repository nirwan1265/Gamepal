import { describe, expect, it } from 'vitest';

import type { MarriageCard, MarriageRank, MarriageSuit } from './deck';
import { scoreMaal, settleRound } from './scoring';

function card(rank: MarriageRank, suit: MarriageSuit, deck: 1 | 2 | 3 = 1): MarriageCard {
  return { id: `${deck}-${suit}-${rank}`, rank, suit, deck };
}

describe('scoreMaal', () => {
  const tiplu = card('A', 'hearts');

  it('scores single maal and a marriage using Pagat values', () => {
    expect(scoreMaal([card('A', 'hearts', 2)], tiplu)).toBe(3);
    expect(scoreMaal([card('K', 'hearts'), card('A', 'hearts', 2), card('2', 'hearts')], tiplu)).toBe(10);
  });

  it('scores a double marriage as 30', () => {
    expect(scoreMaal([
      card('K', 'hearts', 1), card('K', 'hearts', 2),
      card('A', 'hearts', 2), card('A', 'hearts', 3),
      card('2', 'hearts', 1), card('2', 'hearts', 2),
    ], tiplu)).toBe(30);
  });
});

describe('settleRound', () => {
  it('creates a zero-sum play-money settlement', () => {
    const rows = settleRound([
      { id: 0, name: 'Winner', balance: 1000, hasSeenMaal: true, maalPoints: 10 },
      { id: 1, name: 'Seen', balance: 1000, hasSeenMaal: true, maalPoints: 2 },
      { id: 2, name: 'Unseen', balance: 1000, hasSeenMaal: false, maalPoints: 0 },
    ], 0, 2);

    expect(rows.map((row) => row.change)).toEqual([62, -18, -44]);
    expect(rows.reduce((total, row) => total + row.change, 0)).toBe(0);
  });
});
