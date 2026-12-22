import type { Source } from '../deckPrep';
import type { MarriageRank, MarriageSuit } from '@/src/games/marriage/deck';

export type FlashCard = {
  id: string;
  rank: MarriageRank;
  suit: MarriageSuit;
  deck: 1;
};

export type FlashHandCategory = 'trail' | 'pure-sequence' | 'sequence' | 'colour' | 'pair' | 'high-card';
export type FlashSequenceRule = 'a23-high' | 'akq-high';

export type RankedFlashHand = {
  category: FlashHandCategory;
  categoryRank: number;
  tieBreak: number[];
};

const suits: MarriageSuit[] = ['clubs', 'diamonds', 'hearts', 'spades'];
const ranks: MarriageRank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const categoryRanks: Record<FlashHandCategory, number> = {
  'high-card': 1,
  pair: 2,
  colour: 3,
  sequence: 4,
  'pure-sequence': 5,
  trail: 6,
};

export const flashHandLabels: Record<FlashHandCategory, string> = {
  trail: 'Trial',
  'pure-sequence': 'Pure sequence',
  sequence: 'Sequence',
  colour: 'Colour',
  pair: 'Pair',
  'high-card': 'High card',
};

export function createFlashDeck(): FlashCard[] {
  return suits.flatMap((suit) => ranks.map((rank) => ({ id: `flash-${suit}-${rank}`, rank, suit, deck: 1 as const })));
}

export function shuffleFlashCards(cards: FlashCard[], random: () => number = Math.random): FlashCard[] {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function dealFlash(playerCount: number, random: Source<FlashCard> = Math.random, first = 0): FlashCard[][] {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 17) {
    throw new Error('Flash supports between 2 and 17 players with one 52-card deck.');
  }
  const deck = typeof random === 'function' ? shuffleFlashCards(createFlashDeck(), random) : random;
  return Array.from({ length: playerCount }, (_, seat) => {
    const i = (seat - first + playerCount) % playerCount;
    return [deck[i], deck[i + playerCount], deck[i + playerCount * 2]];
  });
}

export function rankFlashHand(cards: FlashCard[], sequenceRule: FlashSequenceRule = 'a23-high'): RankedFlashHand {
  if (cards.length !== 3) throw new Error('A Flash hand must contain exactly three cards.');

  const values = cards.map((card) => rankValue(card.rank)).sort((left, right) => right - left);
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const sameSuit = cards.every((card) => card.suit === cards[0].suit);
  const sequenceValue = getSequenceValue(values, sequenceRule);
  const groups = [...counts.entries()].sort((left, right) => right[1] - left[1] || right[0] - left[0]);

  if (groups[0][1] === 3) return ranked('trail', [groups[0][0]]);
  if (sameSuit && sequenceValue !== undefined) return ranked('pure-sequence', [sequenceValue]);
  if (sequenceValue !== undefined) return ranked('sequence', [sequenceValue]);
  if (sameSuit) return ranked('colour', values);
  if (groups[0][1] === 2) return ranked('pair', [groups[0][0], groups[1][0]]);
  return ranked('high-card', values);
}

export function compareFlashHands(left: FlashCard[], right: FlashCard[], sequenceRule: FlashSequenceRule = 'a23-high'): number {
  const leftRank = rankFlashHand(left, sequenceRule);
  const rightRank = rankFlashHand(right, sequenceRule);
  if (leftRank.categoryRank !== rightRank.categoryRank) return leftRank.categoryRank - rightRank.categoryRank;
  const length = Math.max(leftRank.tieBreak.length, rightRank.tieBreak.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (leftRank.tieBreak[index] ?? 0) - (rightRank.tieBreak[index] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

export function legalBetRange(currentStake: number, seen: boolean, balance: number): { min: number; max: number } | undefined {
  const minimum = currentStake * (seen ? 2 : 1);
  if (balance < minimum) return undefined;
  return { min: minimum, max: Math.min(balance, currentStake * (seen ? 4 : 2)) };
}

function ranked(category: FlashHandCategory, tieBreak: number[]): RankedFlashHand {
  return { category, categoryRank: categoryRanks[category], tieBreak };
}

function rankValue(rank: MarriageRank): number {
  return ranks.indexOf(rank) + 2;
}

function getSequenceValue(values: number[], rule: FlashSequenceRule): number | undefined {
  const unique = [...new Set(values)];
  if (unique.length !== 3) return undefined;
  const isAceTwoThree = unique[0] === 14 && unique[1] === 3 && unique[2] === 2;
  const isAceKingQueen = unique[0] === 14 && unique[1] === 13 && unique[2] === 12;
  if (isAceTwoThree) return rule === 'a23-high' ? 15 : 14;
  if (isAceKingQueen) return rule === 'akq-high' ? 15 : 14;
  if (unique[0] - 1 === unique[1] && unique[1] - 1 === unique[2]) return unique[0];
  return undefined;
}
