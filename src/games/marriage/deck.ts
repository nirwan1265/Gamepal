import type { Source } from '../deckPrep';
export const marriageSuits = ['clubs', 'diamonds', 'hearts', 'spades'] as const;
export const marriageRanks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;

export type MarriageSuit = (typeof marriageSuits)[number];
export type MarriageRank = (typeof marriageRanks)[number];

export type MarriageCard = {
  id: string;
  rank: MarriageRank;
  suit: MarriageSuit;
  deck: 1 | 2 | 3;
};

export type MarriageDeal = {
  hands: MarriageCard[][];
  stock: MarriageCard[];
  firstDiscard: MarriageCard;
};

export function createMarriageDeck(): MarriageCard[] {
  return ([1, 2, 3] as const).flatMap((deck) =>
    marriageSuits.flatMap((suit) =>
      marriageRanks.map((rank) => ({ id: `${deck}-${suit}-${rank}`, rank, suit, deck })),
    ),
  );
}

export function shuffleCards(cards: MarriageCard[], random: () => number = Math.random): MarriageCard[] {
  const shuffled = [...cards];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

export function dealMarriage(playerCount: number, random: Source<MarriageCard> = Math.random, firstSeat = 0): MarriageDeal {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 5) {
    throw new Error('Marriage supports between 2 and 5 players.');
  }

  const deck = typeof random === 'function' ? shuffleCards(createMarriageDeck(), random) : random;
  const hands = Array.from({ length: playerCount }, () => [] as MarriageCard[]);
  let cursor = 0;

  for (let cardNumber = 0; cardNumber < 21; cardNumber += 1) {
    for (let playerIndex = 0; playerIndex < playerCount; playerIndex += 1) {
      hands[(firstSeat + playerIndex) % playerCount].push(deck[cursor]);
      cursor += 1;
    }
  }

  const firstDiscard = deck[cursor];
  return { hands, firstDiscard, stock: deck.slice(cursor + 1) };
}
