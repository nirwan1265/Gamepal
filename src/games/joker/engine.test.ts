import { describe, expect, it } from 'vitest';

import type { FlashCard } from '../flash/engine';
import type { MarriageRank, MarriageSuit } from '../marriage/deck';
import { dealJoker, nextJokerPlayer, removeRankPairs, type JokerCard } from './engine';

let id = 0;
function card(rank: MarriageRank, suit: MarriageSuit): FlashCard { id += 1; return { id: `${id}`, rank, suit, deck: 1 }; }

describe('Joker engine', () => {
  it('deals 53 cards across four players and removes all initial pairs', () => {
    const dealt = dealJoker(() => 0.31);
    expect(dealt.reduce((sum, item) => sum + item.hand.length + item.pairsRemoved * 2, 0)).toBe(53);
    for (const player of dealt) {
      const ranks = player.hand.filter((item) => item.rank !== 'JOKER').map((item) => item.rank);
      expect(new Set(ranks).size).toBe(ranks.length);
    }
  });

  it('removes pairs by rank while leaving the unmatched joker', () => {
    const joker: JokerCard = { id: 'joker', rank: 'JOKER', suit: 'joker', deck: 1 };
    const result = removeRankPairs([card('7', 'clubs'), card('7', 'hearts'), card('7', 'spades'), joker]);
    expect(result.pairsRemoved).toBe(1);
    expect(result.hand.map((item) => item.rank).sort()).toEqual(['7', 'JOKER']);
  });

  it('skips safe players when choosing the next hand', () => {
    const lone = card('A', 'clubs');
    expect(nextJokerPlayer([{ hand: [lone] }, { hand: [] }, { hand: [lone] }, { hand: [] }], 0)).toBe(2);
    expect(nextJokerPlayer([{ hand: [lone] }, { hand: [] }, { hand: [] }, { hand: [] }], 0)).toBe(0);
  });
});
