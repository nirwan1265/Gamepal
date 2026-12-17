import { describe, expect, it } from 'vitest';
import { createRound, playMarriage, type MarriageAction } from './engine';
import { createMarriageDeck } from './deck';
import { describeTransfer, finalCardAnchor, handCardAnchor } from './presentation';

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

  it('animates dropped draws from the hand release point while preserving card visibility', () => {
    const before = { ...createRound(['A', 'B'], () => 0), handVisible: true };
    const release = { x: 145, y: 260 };
    for (const source of ['stock', 'discard'] as const) {
      const action = { type: 'draw', source } as const;
      const after = playMarriage(before, action);
      const transfer = describeTransfer(before, after, action, true, before.players[0].hand[0].id, release);
      expect(transfer?.flights).toEqual([{
        from: source,
        to: handCardAnchor(before.players[0].hand[0].id),
        fromPoint: release,
        card: source === 'discard' ? before.discardPile.at(-1) : undefined,
      }]);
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
    expect(hidden?.flights.every(flight => flight.from === 'computer-hand' && flight.to === 'group-stack:0:0' && flight.card === undefined)).toBe(true);
    expect(hidden?.movingIds).toBeUndefined();

    const open = { ...before, handVisible: true };
    expect(describeTransfer(open, after, action, false)).toEqual(hidden);
    const visible = describeTransfer(open, after, action, true);
    expect(visible?.flights.map(flight => flight.card)).toEqual(hand);
    expect(visible?.flights.map(flight => flight.from)).toEqual(hand.map(card => handCardAnchor(card.id)));
    expect(visible?.movingIds).toEqual(action.ids);
  });

  it('flies a dropped group from the felt to the player’s own stack', () => {
    const before = { ...createRound(['A', 'B'], () => 0), handVisible: true };
    const cards = createMarriageDeck().filter(card => card.rank === '7' && card.suit === 'clubs');
    before.players[0].hand = cards;
    const action = { type: 'group', ids: cards.map(card => card.id) } as const;
    const after = playMarriage(before, action);
    const release = { x: 290, y: 145 };
    const transfer = describeTransfer(before, after, action, true, undefined, release);
    expect(transfer?.movingIds).toEqual(action.ids);
    expect(transfer?.flights.map(({ card }) => card)).toEqual(cards);
    expect(transfer?.flights.every(flight => flight.to === 'group-stack:0:0' && flight.fromPoint === release)).toBe(true);
  });

  it('targets the next stack at each computer seat and keeps its cards private', () => {
    for (const seat of [1, 2, 3, 4]) {
      const before = createRound(['A', 'B', 'C', 'D', 'E'], () => 0, seat);
      const deck = createMarriageDeck();
      before.players[seat].hand = deck.filter(card => card.suit === 'hearts' && ['6', '9'].includes(card.rank));
      const group = (rank: string) => ({ type: 'group' as const, ids: before.players[seat].hand.filter(c => c.rank === rank).map(c => c.id) });
      const first = playMarriage(before, group('6'));
      const second = playMarriage(first, group('9'));
      const motion = describeTransfer(first, second, group('9'), false);
      expect(motion?.flights.map(f => f.to)).toEqual(Array(3).fill(`group-stack:${seat}:1`));
      expect(motion?.flights.every(f => !f.card)).toBe(true);
    }
  });

  it('makes a computer discard travel face down until it is public on the table', () => {
    const before = playMarriage(createRound(['A', 'B'], () => 0), { type: 'draw', source: 'stock' });
    const action: MarriageAction = { type: 'discard', id: before.drawnCardId! };
    const after = playMarriage(before, action);
    const transfer = describeTransfer(before, after, action, false);
    expect(transfer?.flights).toEqual([{ from: 'computer-hand', to: 'discard', card: undefined }]);
    expect(after.discardPile.at(-1)?.id).toBe(action.id);
  });

  it('moves only the returned final cards to the visible hand', () => {
    const before = { ...createRound(['A', 'B'], () => 0), handVisible: true };
    const cards = createMarriageDeck().filter(card => card.rank === '7' && card.suit === 'clubs');
    before.maalCard = before.stock[0];
    before.players[0].finalGroups = [{ cards, kind: 'tunnella' }];
    before.players[0].hasSeenMaal = true;
    const action = { type: 'return-final', groupIndex: 0, cardId: cards[0].id } as const;
    const after = playMarriage(before, action);
    const transfer = describeTransfer(before, after, action, true);
    expect(transfer?.flights.map(flight => flight.from)).toEqual(cards.map(card => finalCardAnchor(card.id)));
    expect(transfer?.flights.every(flight => flight.to === 'hand')).toBe(true);
    expect(transfer?.movingIds).toEqual(cards.map(card => card.id));
    expect(describeTransfer(before, after, action, false)).toBeUndefined();
  });
});
