const suits = ['hearts', 'clubs', 'diamonds', 'spades'];
const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export type OrderableCard = { id: string; rank: string; suit: string };

export function sortCardsBySuit<T extends OrderableCard>(cards: readonly T[]): T[] {
  return [...cards].sort((a, b) => {
    const suitIndex = (suit: string) => suits.includes(suit) ? suits.indexOf(suit) : suits.length;
    return suitIndex(a.suit) - suitIndex(b.suit) || ranks.indexOf(a.rank) - ranks.indexOf(b.rank);
  });
}
