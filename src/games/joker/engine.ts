import type { Source } from '../deckPrep';
import { createFlashDeck, shuffleFlashCards, type FlashCard } from '../flash/engine';

export type JokerCard = FlashCard | { id: 'joker'; rank: 'JOKER'; suit: 'joker'; deck: 1 };
export type JokerPair = [FlashCard, FlashCard];
export type PairRemoval = { hand: JokerCard[]; pairsRemoved: number; pairs: JokerPair[] };

export function createJokerDeck(): JokerCard[] {
  return [...createFlashDeck(), { id: 'joker', rank: 'JOKER', suit: 'joker', deck: 1 }];
}

export function dealJokerHands(random: Source<JokerCard> = Math.random): JokerCard[][] {
  const deck = typeof random === 'function' ? shuffleJokerCards(createJokerDeck(), random) : random;
  const hands = Array.from({ length: 4 }, () => [] as JokerCard[]);
  deck.forEach((card, index) => hands[index % 4].push(card));
  return hands;
}

export function dealJoker(random: () => number = Math.random): PairRemoval[] {
  return dealJokerHands(random).map(removeRankPairs);
}

export function removeRankPairs(cards: JokerCard[]): PairRemoval {
  const kept: JokerCard[] = [];
  const pairs: JokerPair[] = [];
  const byRank = new Map<string, FlashCard[]>();
  cards.forEach((card) => {
    if (card.rank === 'JOKER') kept.push(card);
    else byRank.set(card.rank, [...(byRank.get(card.rank) ?? []), card]);
  });
  byRank.forEach((rankCards) => {
    for (let index = 0; index + 1 < rankCards.length; index += 2) {
      pairs.push([rankCards[index], rankCards[index + 1]]);
    }
    if (rankCards.length % 2) kept.push(rankCards[rankCards.length - 1]);
  });
  return { hand: kept, pairsRemoved: pairs.length, pairs };
}

export function shuffleJokerCards<T extends JokerCard>(cards: T[], random: () => number = Math.random): T[] {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }
  return shuffled;
}

export function nextJokerPlayer(players: Array<{ hand: JokerCard[] }>, from: number): number | undefined {
  for (let offset = 1; offset <= players.length; offset += 1) {
    const id = (from + offset) % players.length;
    if (players[id].hand.length) return id;
  }
  return undefined;
}
