import { createFlashDeck, shuffleFlashCards, type FlashCard } from '../flash/engine';

export type JokerCard = FlashCard | { id: 'joker'; rank: 'JOKER'; suit: 'joker'; deck: 1 };
export type PairRemoval = { hand: JokerCard[]; pairsRemoved: number };

export function createJokerDeck(): JokerCard[] {
  return [...createFlashDeck(), { id: 'joker', rank: 'JOKER', suit: 'joker', deck: 1 }];
}

export function dealJoker(random: () => number = Math.random): PairRemoval[] {
  const deck = shuffleJokerCards(createJokerDeck(), random);
  const hands = Array.from({ length: 4 }, () => [] as JokerCard[]);
  deck.forEach((card, index) => hands[index % 4].push(card));
  return hands.map(removeRankPairs);
}

export function removeRankPairs(cards: JokerCard[]): PairRemoval {
  const kept: JokerCard[] = [];
  let pairsRemoved = 0;
  const byRank = new Map<string, JokerCard[]>();
  cards.forEach((card) => {
    if (card.rank === 'JOKER') kept.push(card);
    else byRank.set(card.rank, [...(byRank.get(card.rank) ?? []), card]);
  });
  byRank.forEach((rankCards) => {
    pairsRemoved += Math.floor(rankCards.length / 2);
    if (rankCards.length % 2) kept.push(rankCards[rankCards.length - 1]);
  });
  return { hand: kept, pairsRemoved };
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
