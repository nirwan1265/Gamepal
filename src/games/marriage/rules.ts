import { marriageRanks, type MarriageCard, type MarriageRank } from './deck';

export type OpeningGroupKind = 'pure-sequence' | 'tunnella';
export type OpeningValidation = { valid: true; kind: OpeningGroupKind } | { valid: false; reason: string };
export type MaalRole = 'tiplu' | 'jhiplu' | 'poplu' | 'alter' | 'ordinary-joker' | undefined;

const redSuits = new Set(['diamonds', 'hearts']);

export function validateOpeningGroup(cards: MarriageCard[]): OpeningValidation {
  if (cards.length === 3 && cards.every((card) => card.rank === cards[0].rank && card.suit === cards[0].suit)) {
    return { valid: true, kind: 'tunnella' };
  }

  if (cards.length < 3) {
    return { valid: false, reason: 'Select at least three cards.' };
  }

  if (!cards.every((card) => card.suit === cards[0].suit)) {
    return { valid: false, reason: 'A pure sequence must use one suit.' };
  }

  const ranks = cards.map((card) => card.rank);
  if (new Set(ranks).size !== ranks.length) {
    return { valid: false, reason: 'A sequence cannot repeat a rank. Three identical cards are a tunnella.' };
  }

  if (!isConsecutive(ranks)) {
    return { valid: false, reason: 'These cards are not consecutive. Ace can be low in A-2-3 or high in Q-K-A.' };
  }

  return { valid: true, kind: 'pure-sequence' };
}

function isConsecutive(ranks: MarriageRank[]): boolean {
  const lowAce = ranks.map((rank) => marriageRanks.indexOf(rank)).sort((left, right) => left - right);
  if (lowAce.every((rank, index) => index === 0 || rank === lowAce[index - 1] + 1)) return true;

  const highAce = ranks.map((rank) => rank === 'A' ? 13 : marriageRanks.indexOf(rank)).sort((left, right) => left - right);
  return highAce.every((rank, index) => index === 0 || rank === highAce[index - 1] + 1);
}

export function getMaalRole(card: MarriageCard, tiplu: MarriageCard): MaalRole {
  if (card.suit === tiplu.suit && card.rank === tiplu.rank) return 'tiplu';
  if (card.suit === tiplu.suit && card.rank === adjacentRank(tiplu.rank, -1)) return 'jhiplu';
  if (card.suit === tiplu.suit && card.rank === adjacentRank(tiplu.rank, 1)) return 'poplu';
  if (card.rank !== tiplu.rank) return undefined;

  const sameColor = redSuits.has(card.suit) === redSuits.has(tiplu.suit);
  return sameColor ? 'alter' : 'ordinary-joker';
}

function adjacentRank(rank: MarriageRank, offset: -1 | 1): MarriageRank {
  const index = marriageRanks.indexOf(rank);
  return marriageRanks[(index + offset + marriageRanks.length) % marriageRanks.length];
}

export function maalRoleLabel(role: Exclude<MaalRole, undefined>): string {
  return {
    tiplu: 'Tiplu',
    jhiplu: 'Jhiplu',
    poplu: 'Poplu',
    alter: 'Alter',
    'ordinary-joker': 'Joker',
  }[role];
}
