import { marriageRanks, type MarriageCard, type MarriageRank } from './deck';

export type OpeningGroupKind = 'pure-sequence' | 'tunnella';
export type OpeningValidation = { valid: true; kind: OpeningGroupKind } | { valid: false; reason: string };
export type FinalGroupKind = OpeningGroupKind | 'trial' | 'dirty-sequence' | 'dirty-trial' | 'joker-group';
export type FinalGroupValidation = { valid: true; kind: FinalGroupKind } | { valid: false; reason: string };
export type MaalRole = 'tiplu' | 'jhiplu' | 'poplu' | 'alter' | 'ordinary-joker' | undefined;

const redSuits = new Set(['diamonds', 'hearts']);

export const DUBLI_TO_SEE = 7;
export const DUBLI_TO_WIN = 8;

export function isDubli(cards: readonly MarriageCard[]): boolean {
  return cards.length === 2 && cards[0].id !== cards[1].id &&
    cards[0].rank === cards[1].rank && cards[0].suit === cards[1].suit;
}

export function splitDubliPairs(cards: readonly MarriageCard[]): MarriageCard[][] {
  const pairs: MarriageCard[][] = [];
  const unmatched = new Map<string, MarriageCard>();
  for (const card of cards) {
    const key = `${card.rank}-${card.suit}`;
    const match = unmatched.get(key);
    if (match && isDubli([match, card])) {
      pairs.push([match, card]);
      unmatched.delete(key);
    } else {
      unmatched.set(key, card);
    }
  }
  if (!pairs.length || unmatched.size) throw Error('Select complete Dubli pairs. Each pair needs the same rank and suit.');
  return pairs;
}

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

export function replaceFinalGroupCard(cards: readonly MarriageCard[], id: string, replacement: MarriageCard): MarriageCard[] {
  return cards.map(card => card.id === id ? replacement : card);
}

export function validateFinalGroup(cards: MarriageCard[], tiplu: MarriageCard): FinalGroupValidation {
  const naturalGroup = validateOpeningGroup(cards);
  if (naturalGroup.valid) return naturalGroup;

  const trialSize = cards.length === 3 || cards.length === 4;
  if (trialSize && canFormTrial(cards)) {
    return { valid: true, kind: 'trial' };
  }

  if (cards.length < 3) {
    return { valid: false, reason: 'Select at least three cards for a final group.' };
  }

  const naturalCards = cards.filter((card) => !getMaalRole(card, tiplu));
  const jokerCount = cards.length - naturalCards.length;
  if (jokerCount === 0) {
    return { valid: false, reason: 'Use a sequence, tunnella, or a same-rank group of three or four different suits.' };
  }

  if (naturalCards.length === 0) {
    return { valid: true, kind: 'joker-group' };
  }

  if (trialSize && canFormTrial(naturalCards)) {
    return { valid: true, kind: 'dirty-trial' };
  }

  if (canFormSequence(naturalCards, cards.length)) {
    return { valid: true, kind: 'dirty-sequence' };
  }

  return { valid: false, reason: 'These cards cannot form a sequence or trial with the selected maal jokers.' };
}

function canFormTrial(naturalCards: MarriageCard[]): boolean {
  return naturalCards.every((card) => card.rank === naturalCards[0].rank) && new Set(naturalCards.map((card) => card.suit)).size === naturalCards.length;
}

function canFormSequence(naturalCards: MarriageCard[], groupLength: number): boolean {
  if (groupLength > marriageRanks.length) return false;
  if (!naturalCards.every((card) => card.suit === naturalCards[0].suit)) return false;

  const naturalRanks = naturalCards.map((card) => card.rank);
  if (new Set(naturalRanks).size !== naturalRanks.length) return false;

  const lowAceOrder = [...marriageRanks];
  const highAceOrder: MarriageRank[] = [...marriageRanks.slice(1), 'A'];
  return [lowAceOrder, highAceOrder].some((order) => {
    for (let start = 0; start <= order.length - groupLength; start += 1) {
      const window = new Set(order.slice(start, start + groupLength));
      if (naturalRanks.every((rank) => window.has(rank))) return true;
    }
    return false;
  });
}

export function finalGroupLabel(kind: FinalGroupKind): string {
  return {
    'pure-sequence': 'Pure sequence',
    tunnella: 'Tunnella',
    trial: 'Trial',
    'dirty-sequence': 'Joker sequence',
    'dirty-trial': 'Joker trial',
    'joker-group': 'Joker group',
  }[kind];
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
