import { sortCardsBySuit } from '../cardOrder';
import type { MarriageCard } from './deck';
import type { MarriageAction, Round } from './engine';

export type CardFlight = {
  from: string;
  to: string;
  card?: MarriageCard;
  spreadX?: number;
  spreadY?: number;
};

export type MarriageTransfer = {
  label: string;
  flights: CardFlight[];
  movingIds?: string[];
  liftDiscard?: boolean;
  groupIndex?: number;
};

export const handCardAnchor = (id: string) => `hand:${id}`;
export const GROUP_WIDTH = 190;
export const GROUP_GAP = 9;
export const GROUP_INSET = 10;
export const GROUP_CARD_GAP = 5;

export function describeTransfer(before: Round, after: Round, action: MarriageAction, showHand: boolean, lastCustomCard?: string): MarriageTransfer | undefined {
  const visible = showHand && before.handVisible;
  const player = before.players[before.currentPlayer];
  const updated = after.players[before.currentPlayer];
  if (action.type === 'see-maal') return;

  if (action.type === 'draw') {
    let to = 'hand';
    if (visible && lastCustomCard) {
      to = handCardAnchor(lastCustomCard);
    } else if (visible) {
      const sorted = sortCardsBySuit(updated.hand);
      const index = sorted.findIndex(card => card.id === after.drawnCardId);
      const hand = sortCardsBySuit(player.hand);
      const existing = hand[index] ?? hand.at(-1);
      if (existing) to = handCardAnchor(existing.id);
    }
    return {
      label: `Drawing from ${action.source}…`,
      liftDiscard: action.source === 'discard',
      flights: [{ from: action.source, to, card: action.source === 'discard' ? before.discardPile.at(-1) : undefined }],
    };
  }

  if (action.type === 'group') {
    const groups = player.hasSeenMaal ? updated.finalGroups : updated.openingGroups;
    const cards = groups.at(-1)?.cards ?? [];
    return {
      label: player.hasSeenMaal ? 'Laying down a final group…' : 'Laying down an opening group…',
      movingIds: visible ? cards.map(card => card.id) : undefined,
      groupIndex: visible ? groups.length - 1 : undefined,
      flights: cards.map((card, index) => ({
        from: visible ? handCardAnchor(card.id) : 'hand',
        to: 'groups',
        card: visible ? card : undefined,
        spreadX: visible ? (index % 3) * (50 + GROUP_CARD_GAP)
          : (index - (cards.length - 1) / 2) * Math.min(7, 25 / Math.max(1, cards.length - 1)),
        spreadY: visible ? Math.floor(index / 3) * (70 + GROUP_CARD_GAP) : 0,
      })),
    };
  }

  const discarded = after.discardPile.at(-1);
  return {
    label: 'Discarding a card…',
    movingIds: visible && discarded ? [discarded.id] : undefined,
    flights: [{
      from: visible && discarded ? handCardAnchor(discarded.id) : 'hand',
      to: 'discard',
      card: visible ? discarded : undefined,
    }],
  };
}
