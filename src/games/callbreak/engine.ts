import type { Source } from '../deckPrep';
import { createFlashDeck, shuffleFlashCards, type FlashCard } from '../flash/engine';
import type { PlayedTrickCard } from '../cardMotion';

const suitOrder = ['spades', 'hearts', 'clubs', 'diamonds'] as const;
const rankOrder = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;

export type PlayedCallBreakCard = PlayedTrickCard;

export function dealCallBreak(random: Source<FlashCard> = Math.random, first = 0): FlashCard[][] {
  const deck = typeof random === 'function' ? shuffleFlashCards(createFlashDeck(), random) : random;
  return Array.from({ length: 4 }, (_, player) =>
    sortCallBreakHand(Array.from({ length: 13 }, (_, index) => deck[(player - first + 4) % 4 + index * 4])),
  );
}

export function sortCallBreakHand(cards: FlashCard[]): FlashCard[] {
  return [...cards].sort((left, right) => {
    const suit = suitOrder.indexOf(left.suit) - suitOrder.indexOf(right.suit);
    return suit || rankOrder.indexOf(left.rank) - rankOrder.indexOf(right.rank);
  });
}

export function legalCallBreakCards(hand: FlashCard[], trick: PlayedCallBreakCard[]): FlashCard[] {
  if (!trick.length) return hand;
  const ledSuit = trick[0].card.suit;
  const led = hand.filter((card) => card.suit === ledSuit);
  const trumpsPlayed = trick.filter(({ card }) => card.suit === 'spades');

  if (led.length) {
    if (ledSuit !== 'spades' && trumpsPlayed.length) return led;
    const bestLed = Math.max(...trick.filter(({ card }) => card.suit === ledSuit).map(({ card }) => cardValue(card)));
    const beating = led.filter((card) => cardValue(card) > bestLed);
    return beating.length ? beating : led;
  }

  const spades = hand.filter((card) => card.suit === 'spades');
  if (!trumpsPlayed.length) return spades.length ? spades : hand;
  const bestTrump = Math.max(...trumpsPlayed.map(({ card }) => cardValue(card)));
  const overtrumps = spades.filter((card) => cardValue(card) > bestTrump);
  return overtrumps.length ? overtrumps : hand;
}

export function callBreakTrickWinner(trick: PlayedCallBreakCard[]): number {
  if (!trick.length) throw new Error('Cannot score an empty trick.');
  const trumps = trick.filter(({ card }) => card.suit === 'spades');
  const contenders = trumps.length ? trumps : trick.filter(({ card }) => card.suit === trick[0].card.suit);
  return contenders.reduce((best, played) => cardValue(played.card) > cardValue(best.card) ? played : best).playerId;
}

export function scoreCallBreakDeal(bid: number, tricks: number): number {
  if (!Number.isInteger(bid) || bid < 1 || bid > 8) throw new Error('Call Break bids must be from 1 to 8.');
  if (!Number.isInteger(tricks) || tricks < 0 || tricks > 13) throw new Error('Tricks must be from 0 to 13.');
  return tricks >= bid ? Number((bid + (tricks - bid) / 10).toFixed(1)) : -bid;
}

export function settleCallBreakMatch(totals: readonly number[], chipsPerPoint: number) {
  const tenths = totals.map(total => Math.round(total * 10));
  const sum = tenths.reduce((total, score) => total + score, 0);
  const hundredthsPerPoint = Math.round(chipsPerPoint * 100);
  const scale = 10 * tenths.length;
  return {
    average: scale ? sum / scale : 0,
    rows: tenths.map(score => {
      const difference = score * tenths.length - sum;
      return {
        pointDifference: difference / scale,
        chips: hundredthsPerPoint ? difference * hundredthsPerPoint / (100 * scale) : 0,
      };
    }),
  };
}

function cardValue(card: FlashCard): number {
  return rankOrder.indexOf(card.rank) + 2;
}
