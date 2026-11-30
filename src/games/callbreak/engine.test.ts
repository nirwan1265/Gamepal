import { describe, expect, it } from 'vitest';

import type { FlashCard } from '../flash/engine';
import type { MarriageRank, MarriageSuit } from '../marriage/deck';
import { callBreakTrickWinner, dealCallBreak, legalCallBreakCards, scoreCallBreakDeal, settleCallBreakMatch } from './engine';

let id = 0;
function card(rank: MarriageRank, suit: MarriageSuit): FlashCard { id += 1; return { id: `${id}`, rank, suit, deck: 1 }; }

describe('Call Break engine', () => {
  it('deals all 52 cards to four players', () => {
    const hands = dealCallBreak(() => 0.42);
    expect(hands.map((hand) => hand.length)).toEqual([13, 13, 13, 13]);
    expect(new Set(hands.flat().map((item) => item.id))).toHaveLength(52);
  });

  it('forces following and beating the led suit before a trump appears', () => {
    const hand = [card('5', 'hearts'), card('Q', 'hearts'), card('A', 'clubs')];
    expect(legalCallBreakCards(hand, [{ playerId: 0, card: card('J', 'hearts') }]).map((item) => item.rank)).toEqual(['Q']);
    expect(legalCallBreakCards(hand, [{ playerId: 0, card: card('K', 'hearts') }]).map((item) => item.rank)).toEqual(['5', 'Q']);
  });

  it('forces trump and overtrump, but frees the hand when overtrumping is impossible', () => {
    const hand = [card('5', 'spades'), card('Q', 'spades'), card('A', 'clubs')];
    expect(legalCallBreakCards(hand, [{ playerId: 0, card: card('J', 'hearts') }]).every((item) => item.suit === 'spades')).toBe(true);
    expect(legalCallBreakCards(hand, [{ playerId: 0, card: card('J', 'hearts') }, { playerId: 1, card: card('9', 'spades') }]).map((item) => item.rank)).toEqual(['Q']);
    expect(legalCallBreakCards(hand, [{ playerId: 0, card: card('J', 'hearts') }, { playerId: 1, card: card('K', 'spades') }])).toEqual(hand);
  });

  it('forces a higher spade when spades are led and one is available', () => {
    const hand = [card('5', 'spades'), card('Q', 'spades'), card('A', 'hearts')];
    expect(legalCallBreakCards(hand, [{ playerId: 0, card: card('10', 'spades') }]).map((item) => item.rank)).toEqual(['Q']);
  });

  it('awards the highest trump, otherwise the highest led card', () => {
    expect(callBreakTrickWinner([{ playerId: 0, card: card('A', 'hearts') }, { playerId: 1, card: card('2', 'spades') }, { playerId: 2, card: card('K', 'hearts') }])).toBe(1);
    expect(callBreakTrickWinner([{ playerId: 0, card: card('10', 'clubs') }, { playerId: 1, card: card('A', 'diamonds') }, { playerId: 2, card: card('K', 'clubs') }])).toBe(2);
  });

  it('scores made, over, and broken calls', () => {
    expect(scoreCallBreakDeal(3, 3)).toBe(3);
    expect(scoreCallBreakDeal(3, 5)).toBe(3.2);
    expect(scoreCallBreakDeal(3, 2)).toBe(-3);
  });

  it('settles all four players against the final table average', () => {
    expect(settleCallBreakMatch([9.7, -6.3, 9.5, 9.4], 10)).toEqual({
      average: 5.575,
      rows: [
        { pointDifference: 4.125, chips: 41.25 },
        { pointDifference: -11.875, chips: -118.75 },
        { pointDifference: 3.925, chips: 39.25 },
        { pointDifference: 3.825, chips: 38.25 },
      ],
    });
    const fractional = settleCallBreakMatch([10.1, 10.1, 9.8, 10.1], 0.25);
    expect(fractional.rows.map(row => row.chips)).toEqual([0.01875, 0.01875, -0.05625, 0.01875]);
  });

  it('pays zero for equal totals or a points-only match', () => {
    const tied = settleCallBreakMatch([5, 5, 5, 5], 10);
    expect(tied.rows).toEqual(Array.from({ length: 4 }, () => ({ pointDifference: 0, chips: 0 })));
    expect(settleCallBreakMatch([9.7, -6.3, 9.5, 9.4], 0).rows.map(row => row.chips)).toEqual([0, 0, 0, 0]);
  });
});
