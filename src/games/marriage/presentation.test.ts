import { describe, expect, it } from 'vitest';
import { createRound, playMarriage, type MarriageAction } from './engine';
import { createMarriageDeck } from './deck';
import { describeTransfer, handCardAnchor } from './presentation';

describe('Marriage animation privacy', () => {
  it('uses a face-down card for a stock draw and shows only the public top discard', () => {
    const before = { ...createRound(['A', 'B'], () => 0), handVisible: true };
    for (const showHand of [true, false]) {
      const stockDraw = { type: 'draw', source: 'stock' } as const;
      const stock = describeTransfer(before, playMarriage(before, stockDraw), stockDraw, showHand);
      expect(stock?.flights[0].card).toBeUndefined();
      expect(stock?.flights[0].from).toBe('stock');

      const discardDraw = { type: 'draw', source: 'discard' } as const;
      const discard = describeTransfer(before, playMarriage(before, discardDraw), discardDraw, showHand);
      expect(discard?.flights[0].card).toEqual(before.discardPile.at(-1));
      expect(discard?.liftDiscard).toBe(true);
    }
  });

  it('uses the committed cards for visible groups while hiding computer and unrevealed groups', () => {
    const before = createRound(['A', 'B'], () => 0);
    const hand = createMarriageDeck().filter(card => card.rank === '7' && card.suit === 'clubs');
    before.players[0].hand = hand;
    const action: MarriageAction = { type: 'group', ids: hand.map(card => card.id) };
    const after = playMarriage(before, action);
    const hidden = describeTransfer(before, after, action, true);
    expect(hidden?.flights).toHaveLength(3);
    expect(hidden?.flights.every(flight => flight.from === 'hand' && flight.card === undefined)).toBe(true);
    expect(hidden?.movingIds).toBeUndefined();

    const open = { ...before, handVisible: true };
    expect(describeTransfer(open, after, action, false)).toEqual(hidden);
    const visible = describeTransfer(open, after, action, true);
    expect(visible?.flights.map(flight => flight.card)).toEqual(hand);
    expect(visible?.flights.map(flight => flight.from)).toEqual(hand.map(card => handCardAnchor(card.id)));
    expect(visible?.movingIds).toEqual(action.ids);
  });

  it('makes a computer discard travel face down until it is public on the table', () => {
    const before = playMarriage(createRound(['A', 'B'], () => 0), { type: 'draw', source: 'stock' });
    const action: MarriageAction = { type: 'discard', id: before.drawnCardId! };
    const after = playMarriage(before, action);
    const transfer = describeTransfer(before, after, action, false);
    expect(transfer?.flights).toEqual([{ from: 'hand', to: 'discard', card: undefined }]);
    expect(after.discardPile.at(-1)?.id).toBe(action.id);
  });
});
