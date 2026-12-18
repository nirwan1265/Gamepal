import { sortCardsBySuit } from '../cardOrder';
import type { MarriageCard } from './deck';
import { usesFinalGroups, type MarriageAction, type Player, type Round } from './engine';
import { DUBLI_TO_SEE } from './rules';

import { handCardAnchor, type CardFlight, type CardMotion } from '../cardMotion';

export { handCardAnchor } from '../cardMotion';

export type MarriageTransfer = CardMotion & {
  movingIds?: string[];
  liftDiscard?: boolean;
};

export const GROUP_WIDTH = 190;
export const GROUP_GAP = 9;
export const GROUP_INSET = 10;
export const GROUP_CARD_GAP = 5;
export const groupStackAnchor = (seat: number, index: number) => `group-stack:${seat}:${index}`;
export const finalCardAnchor = (id: string) => `final:${id}`;
export function groupCardAdvance(count: number) {
  return Math.min(50 + GROUP_CARD_GAP, (GROUP_WIDTH - 2 * GROUP_INSET - 50) / Math.max(1, count - 1));
}

export function describeTransfer(before: Round, after: Round, action: MarriageAction, showHand: boolean,
  lastCustomCard?: string, fromPoint?: CardFlight['fromPoint']): MarriageTransfer | undefined {
  const visible = showHand && before.handVisible;
  const hand = visible ? 'hand' : 'computer-hand';
  const player = before.players[before.currentPlayer];
  const updated = after.players[before.currentPlayer];
  if (action.type === 'see-maal' || action.type === 'toggle-dubli' || action.type === 'return-opening' || action.type === 'return-dubli' || action.type === 'extend-final' || action.type === 'move-final' ||
    action.type === 'swap-final' || action.type === 'swap-hand-final') return;

  if (action.type === 'return-final') {
    if (!visible) return;
    const looseIds = new Set(player.hand.map(card => card.id));
    const returned = updated.hand.filter(card => !looseIds.has(card.id));
    return {
      label: returned.length === 1 ? 'Returning card to your hand…' : 'Returning group to your hand…',
      movingIds: returned.map(card => card.id),
      flights: returned.map((card, index) => ({
        from: finalCardAnchor(card.id), to: 'hand', card, spreadX: (index - (returned.length - 1) / 2) * 6,
      })),
    };
  }

  if (action.type === 'draw') {
    let to = hand;
    if (visible && lastCustomCard) {
      to = handCardAnchor(lastCustomCard);
    } else if (visible) {
      const sorted = sortCardsBySuit(updated.hand);
      const index = sorted.findIndex(card => card.id === after.drawnCardId);
      const sortedHand = sortCardsBySuit(player.hand);
      const existing = sortedHand[index] ?? sortedHand.at(-1);
      if (existing) to = handCardAnchor(existing.id);
    }
    return {
      label: `Drawing from ${action.source}…`,
      liftDiscard: action.source === 'discard',
      flights: [{ from: action.source, to, card: action.source === 'discard' ? before.discardPile.at(-1) : undefined,
        ...(fromPoint && { fromPoint }) }],
    };
  }

  if (action.type === 'group') return describeGroupTransfer(player, updated, visible, fromPoint, after.winnerId);

  const discarded = after.discardPile.at(-1);
  return {
    label: 'Discarding a card…',
    movingIds: visible && discarded ? [discarded.id] : undefined,
    flights: [{
      from: visible && discarded ? handCardAnchor(discarded.id) : hand,
      to: 'discard',
      card: visible ? discarded : undefined,
    }],
  };
}

export function describeGroupTransfer(player: Player, updated: Player, visible: boolean,
  fromPoint?: CardFlight['fromPoint'], winnerId?: number): MarriageTransfer {
  const final = usesFinalGroups(player);
  const groups = final ? updated.finalGroups : updated.openingGroups;
  const newPairs = player.dubli ? updated.dublis?.slice(player.dublis?.length ?? 0) ?? [] : [];
  const cards = player.dubli ? newPairs.flat() : groups.at(-1)?.cards ?? [];
  const winningDubli = !!player.dubli && winnerId === player.id;
  const showingDubli = visible && (winningDubli || (!!player.dubli && (player.dublis?.length ?? 0) < DUBLI_TO_SEE &&
    (updated.dublis?.length ?? 0) >= DUBLI_TO_SEE));
  const release = visible ? fromPoint : undefined;
  const firstStack = player.dubli ? player.dublis?.length ?? 0 : player.openingGroups.length + player.finalGroups.length;
  const stackSize = player.dubli ? 2 : cards.length;
  return {
    label: winningDubli ? 'Laying down the winning pairs…' : showingDubli ? 'Showing Dubli…'
      : player.dubli ? 'Adding Dubli pairs…' : final ? 'Laying down a final group…' : 'Laying down an opening group…',
    movingIds: visible ? cards.map(card => card.id) : undefined,
    flights: cards.map((card, index) => ({
      from: visible ? handCardAnchor(card.id) : 'computer-hand',
      to: groupStackAnchor(player.id, firstStack + Math.floor(index / stackSize)),
      card: visible || winningDubli ? card : undefined,
      ...(release && { fromPoint: release }),
      endScale: .3,
      spreadX: (index % stackSize - (stackSize - 1) / 2) * 5,
    })),
  };
}
