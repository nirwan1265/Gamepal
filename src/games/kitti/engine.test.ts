import { describe, expect, it } from 'vitest';

import type { FlashCard } from '../flash/engine';
import type { MarriageRank, MarriageSuit } from '../marriage/deck';
import { dealKitti, kittiShowingOrder, resolveKitti, splitCarriedPot, validateKittiGroups, type KittiGroups } from './engine';

function card(rank: MarriageRank, suit: MarriageSuit): FlashCard {
  cardNumber += 1;
  return { id: `${suit}-${rank}-${cardNumber}`, rank, suit, deck: 1 };
}

let cardNumber = 0;

const strong: FlashCard[] = [card('A', 'clubs'), card('A', 'diamonds'), card('A', 'hearts')];
const middle: FlashCard[] = [card('K', 'clubs'), card('K', 'diamonds'), card('2', 'hearts')];
const weak: FlashCard[] = [card('9', 'clubs'), card('7', 'diamonds'), card('4', 'hearts')];

describe('Kitti dealing and arrangement', () => {
  it('deals nine unique cards to five players', () => {
    const hands = dealKitti(5, () => 0.25);
    expect(hands).toHaveLength(5);
    expect(hands.every((hand) => hand.length === 9)).toBe(true);
    expect(new Set(hands.flat().map((item) => item.id))).toHaveLength(45);
  });

  it('requires strongest-to-weakest groups', () => {
    expect(validateKittiGroups([strong, middle, weak], 'akq-high')).toEqual({ valid: true });
    expect(validateKittiGroups([weak, middle, strong], 'akq-high')).toEqual({ valid: false, reason: 'Kitti groups must be strongest first, then middle, then weakest.' });
  });

  it('rotates the first card with the starting seat', () => {
    const first = dealKitti(4, () => 0.25);
    const next = dealKitti(4, () => 0.25, 1);
    expect(next).toEqual([first[3], first[0], first[1], first[2]]);
  });

  it('starts showings from the deal starter and skips packed seats', () => {
    expect(kittiShowingOrder([0, 1, 3], 1)).toEqual([1, 3, 0]);
    expect(kittiShowingOrder([0, 1, 3], 2)).toEqual([3, 0, 1]);
    expect(kittiShowingOrder([0, 1], 3)).toEqual([0, 1]);
  });
});

describe('Kitti resolution', () => {
  const player = (id: number, groups: FlashCard[][]) => ({ id, groups: groups as KittiGroups });

  it('awards the deal for two consecutive round wins', () => {
    const result = resolveKitti([
      player(0, [strong, middle, weak]),
      player(1, [middle, weak, [card('8', 'clubs'), card('6', 'diamonds'), card('3', 'hearts')]]),
    ], 'akq-high');
    expect(result.winnerId).toBe(0);
    expect(result.roundWinners.slice(0, 2)).toEqual([0, 0]);
  });

  it('carries the pot when wins alternate and nobody takes two in a row', () => {
    const result = resolveKitti([
      player(0, [strong, weak, middle]),
      player(1, [middle, strong, weak]),
    ], 'akq-high');
    expect(result.roundWinners).toEqual([0, 1, 0]);
    expect(result.isKitti).toBe(true);
    expect(result.winnerId).toBeUndefined();
  });

  it('treats a tied showing as won by nobody', () => {
    const tied = [card('A', 'clubs'), card('9', 'clubs'), card('4', 'clubs')];
    const tiedOtherSuit = [card('A', 'hearts'), card('9', 'hearts'), card('4', 'hearts')];
    const result = resolveKitti([player(0, [tied, middle, weak]), player(1, [tiedOtherSuit, weak, middle])], 'akq-high');
    expect(result.roundWinners[0]).toBeUndefined();
  });

  it('divides a carried pot equally when the table quits', () => {
    expect(splitCarriedPot([-20, -20, -20, -20], 80)).toEqual([0, 0, 0, 0]);
    expect(splitCarriedPot([-10, -10, -10], 30)).toEqual([0, 0, 0]);
  });
});
