import { describe, expect, it } from 'vitest';

import { compareFlashHands, dealFlash, legalBetRange, rankFlashHand, type FlashCard } from './engine';
import type { MarriageRank, MarriageSuit } from '../marriage/deck';

function card(rank: MarriageRank, suit: MarriageSuit): FlashCard {
  return { id: `${suit}-${rank}`, rank, suit, deck: 1 };
}

describe('Flash hand ranking', () => {
  it('orders all six hand categories', () => {
    const hands: FlashCard[][] = [
      [card('A', 'clubs'), card('A', 'diamonds'), card('A', 'hearts')],
      [card('A', 'hearts'), card('2', 'hearts'), card('3', 'hearts')],
      [card('K', 'clubs'), card('Q', 'diamonds'), card('J', 'hearts')],
      [card('A', 'spades'), card('9', 'spades'), card('4', 'spades')],
      [card('K', 'clubs'), card('K', 'diamonds'), card('2', 'hearts')],
      [card('A', 'clubs'), card('9', 'diamonds'), card('4', 'hearts')],
    ];
    expect(hands.map((hand) => rankFlashHand(hand).category)).toEqual(['trail', 'pure-sequence', 'sequence', 'colour', 'pair', 'high-card']);
    for (let index = 0; index < hands.length - 1; index += 1) expect(compareFlashHands(hands[index], hands[index + 1])).toBeGreaterThan(0);
  });

  it('compares colour, pair, and high-card hands by every needed kicker', () => {
    expect(compareFlashHands([card('A', 'hearts'), card('9', 'hearts'), card('5', 'hearts')], [card('A', 'clubs'), card('9', 'clubs'), card('4', 'clubs')])).toBeGreaterThan(0);
    expect(compareFlashHands([card('8', 'clubs'), card('8', 'hearts'), card('K', 'spades')], [card('8', 'diamonds'), card('8', 'spades'), card('Q', 'clubs')])).toBeGreaterThan(0);
    expect(compareFlashHands([card('A', 'clubs'), card('10', 'hearts'), card('7', 'spades')], [card('A', 'diamonds'), card('10', 'clubs'), card('6', 'hearts')])).toBeGreaterThan(0);
  });

  it('supports both common top-sequence rules and never treats K-A-2 as a run', () => {
    const a23 = [card('A', 'clubs'), card('2', 'diamonds'), card('3', 'hearts')];
    const akq = [card('A', 'diamonds'), card('K', 'clubs'), card('Q', 'spades')];
    expect(compareFlashHands(a23, akq, 'a23-high')).toBeGreaterThan(0);
    expect(compareFlashHands(a23, akq, 'akq-high')).toBeLessThan(0);
    expect(rankFlashHand([card('K', 'clubs'), card('A', 'diamonds'), card('2', 'hearts')]).category).toBe('high-card');
  });

  it('leaves exact ties tied without using suit', () => {
    expect(compareFlashHands([card('A', 'clubs'), card('9', 'clubs'), card('4', 'clubs')], [card('A', 'hearts'), card('9', 'hearts'), card('4', 'hearts')])).toBe(0);
  });
});

describe('Flash table rules', () => {
  it('deals three unique cards to as many as 17 players', () => {
    const hands = dealFlash(17, () => 0.5);
    expect(hands).toHaveLength(17);
    expect(new Set(hands.flat().map((item) => item.id))).toHaveLength(51);
  });

  it('makes a seen bet cost twice a blind bet', () => {
    expect(legalBetRange(5, false, 100)).toEqual({ min: 5, max: 10 });
    expect(legalBetRange(5, true, 100)).toEqual({ min: 10, max: 20 });
    expect(legalBetRange(5, true, 9)).toBeUndefined();
  });
});
