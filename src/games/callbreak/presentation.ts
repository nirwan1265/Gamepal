import { handCardAnchor, type CardMotion } from '../cardMotion';
import type { PlayedCallBreakCard } from './engine';
import type { Round } from './table';

export const trickCardAnchor = (position: number) => `trick:${position}`;
export const trickPileAnchor = (seat: number) => `won:${seat}`;

export type TrickMotion = {
  play: CardMotion;
  collect?: CardMotion;
  cards: PlayedCallBreakCard[];
  played: PlayedCallBreakCard;
};

export function describeTrickMotion(before: Round, after: Round, fromHand: boolean, fromPoint?: { x: number; y: number }): TrickMotion {
  const completed = after.history.length > before.history.length;
  const cards = completed ? after.history[after.history.length - 1] : after.trick;
  return describeCardTrick(before.players.map(player => player.name), cards, completed ? after.current : undefined, fromHand, fromPoint);
}

export function describeCardTrick(names: string[], cards: PlayedCallBreakCard[], winner: number | undefined,
  fromHand: boolean, fromPoint?: { x: number; y: number }): TrickMotion {
  const played = cards[cards.length - 1];
  const name = names[played.playerId];
  return {
    cards,
    played,
    play: {
      label: `${name === 'You' ? 'You play' : `${name} plays`} ${played.card.rank} of ${played.card.suit}`,
      flights: [{
        from: fromHand ? handCardAnchor(played.card.id) : 'hand',
        to: trickCardAnchor(cards.length - 1),
        card: played.card,
        ...(fromPoint && { fromPoint }),
      }],
    },
    collect: winner !== undefined ? {
      label: `${names[winner] === 'You' ? 'You collect' : `${names[winner]} collects`} the trick`,
      flights: cards.map(({ card }, index) => ({
        from: trickCardAnchor(index),
        to: trickPileAnchor(winner),
        card,
        spreadX: (index - 1.5) * 2,
        spreadY: (index - 1.5) * -2,
        endScale: 0.45,
      })),
    } : undefined,
  };
}
