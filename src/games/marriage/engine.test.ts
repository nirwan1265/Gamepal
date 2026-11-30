import { describe, expect, it } from 'vitest';
import { createMarriageDeck, type MarriageRank, type MarriageSuit } from './deck';
import { createRound, playMarriage, restoreFinalGroupEdit, type Round } from './engine';
import { scorePlayerMaal } from './scoring';

const deck = createMarriageDeck();
const card = (rank: MarriageRank, suit: MarriageSuit, copy = 1) => deck.find(item =>
  item.rank === rank && item.suit === suit && item.deck === copy)!;

function withFinalGroup(maalCard = card('K', 'clubs'), firstLooseCards = [
  card('J', 'hearts'), card('Q', 'hearts'), card('K', 'hearts'),
]): Round {
  const openingGroups = (['hearts', 'clubs', 'spades'] as const).map(suit => ({
    cards: (['A', '2', '3'] as const).map(rank => card(rank, suit)),
    kind: 'pure-sequence' as const,
    isInitialTunnella: false,
  }));
  const group = { cards: (['6', '7', '8', '9'] as const).map(rank => card(rank, 'diamonds')), kind: 'pure-sequence' as const };
  const loose = [
    ...firstLooseCards, card('4', 'clubs'),
    card('5', 'clubs'), card('6', 'clubs'), card('4', 'spades'), card('5', 'spades'),
  ];
  const dealt = [...openingGroups.flatMap(item => item.cards), ...group.cards, ...loose];
  const rest = deck.filter(item => item.id !== maalCard.id && !dealt.some(held => held.id === item.id));
  const player = createRound(['A', 'B'], () => 0).players;
  return {
    players: [
      { ...player[0], hand: loose, dealtCardIds: dealt.map(item => item.id), openingGroups, finalGroups: [group], hasSeenMaal: true },
      { ...player[1], hand: rest.slice(0, 21), dealtCardIds: rest.slice(0, 21).map(item => item.id) },
    ],
    stock: [...rest.slice(22), maalCard],
    discardPile: [rest[21]],
    currentPlayer: 0,
    handVisible: true,
    hasDrawn: false,
    maalCard,
  };
}

describe('editable Marriage final groups', () => {
  function withAdjacentFinalGroups(maalCard = card('K', 'clubs')) {
    const target = [card('10', 'diamonds'), card('J', 'diamonds'), card('Q', 'diamonds')];
    return playMarriage(withFinalGroup(maalCard, target), { type: 'group', ids: target.map(card => card.id) });
  }

  it('undoes and redoes a final-group swap while preserving the completed draw', () => {
    const drawn = playMarriage(withAdjacentFinalGroups(card('9', 'diamonds', 2)), { type: 'draw', source: 'stock' });
    const [source, target] = drawn.players[0].finalGroups;
    const edited = playMarriage(drawn, {
      type: 'swap-final', fromGroupIndex: 0, toGroupIndex: 1, cardId: source.cards[3].id, targetCardId: target.cards[0].id,
    });
    const restored = restoreFinalGroupEdit(edited, drawn, edited);
    expect(restored).toEqual(drawn);
    expect(restoreFinalGroupEdit(restored!, drawn, edited)).toBeUndefined();
    expect(restoreFinalGroupEdit(restored!, edited, restored!)).toEqual(edited);
    const discarded = playMarriage(edited, { type: 'discard', id: drawn.drawnCardId! });
    expect(restoreFinalGroupEdit(discarded, drawn, edited)).toBeUndefined();
  });

  it.each(['stock', 'discard'] as const)('undoes a final group edit across a later %s draw', source => {
    const before = withAdjacentFinalGroups();
    const edited = playMarriage(before, {
      type: 'return-final', groupIndex: 0, cardId: before.players[0].finalGroups[0].cards[3].id,
    });
    const drawn = playMarriage(edited, { type: 'draw', source });
    const restored = restoreFinalGroupEdit(drawn, before, edited);
    expect(restored).toEqual({
      ...drawn,
      players: [
        { ...drawn.players[0], hand: [...before.players[0].hand, drawn.players[0].hand.at(-1)], finalGroups: before.players[0].finalGroups },
        drawn.players[1],
      ],
    });
    expect(restored?.stock).toBe(drawn.stock);
    expect(restored?.discardPile).toBe(drawn.discardPile);
    expect(restoreFinalGroupEdit(restored!, drawn, restored!)).toEqual(drawn);
    expect(restoreFinalGroupEdit(drawn, edited, drawn)).toBeUndefined();
    const returned = playMarriage(drawn, { type: 'return-final', groupIndex: 0 });
    expect(restoreFinalGroupEdit(returned, before, edited)).toBeUndefined();
  });

  it.each(['stock', 'discard'] as const)('redoes a final group edit after drawing from %s since undo', source => {
    const before = withAdjacentFinalGroups();
    const edited = playMarriage(before, { type: 'return-final', groupIndex: 0 });
    const undone = restoreFinalGroupEdit(edited, before, edited)!;
    const drawn = playMarriage(undone, { type: 'draw', source });
    const redone = restoreFinalGroupEdit(drawn, edited, undone);
    expect(redone).toEqual(playMarriage(edited, { type: 'draw', source }));
    expect(restoreFinalGroupEdit(redone!, drawn, redone!)).toEqual(drawn);
  });

  it.each([false, true])('swaps cards and reclassifies both final groups (after draw: %s)', afterDraw => {
    const grouped = withAdjacentFinalGroups(card('9', 'diamonds', 2));
    const before = afterDraw ? playMarriage(grouped, { type: 'draw', source: 'stock' }) : grouped;
    const player = before.players[0];
    const [source, target] = player.finalGroups;
    const after = playMarriage(before, {
      type: 'swap-final', fromGroupIndex: 0, toGroupIndex: 1, cardId: source.cards[3].id, targetCardId: target.cards[0].id,
    });
    expect(after.players[0]).toEqual({
      ...player,
      finalGroups: [
        { cards: [...source.cards.slice(0, 3), target.cards[0]], kind: 'dirty-sequence' },
        { cards: [source.cards[3], ...target.cards.slice(1)], kind: 'dirty-sequence' },
      ],
    });
    expect(after.players[0].hand).toBe(player.hand);
    expect(after.players[1]).toBe(before.players[1]);
    expect(after.stock).toBe(before.stock);
    expect(after.discardPile).toBe(before.discardPile);
    expect(after.hasDrawn).toBe(before.hasDrawn);
    expect(after.drawnCardId).toBe(before.drawnCardId);
    expect(after.currentPlayer).toBe(before.currentPlayer);
    expect(before.players[0].finalGroups).toEqual([source, target]);
  });

  it('keeps both final groups intact when a swap would invalidate either one', () => {
    const before = withAdjacentFinalGroups(card('9', 'diamonds', 2));
    const [source, target] = before.players[0].finalGroups;
    const action = { type: 'swap-final', fromGroupIndex: 0, toGroupIndex: 1, cardId: source.cards[3].id } as const;
    expect(() => playMarriage(before, { ...action, targetCardId: target.cards[1].id })).toThrow('original group must stay valid');
    expect(() => playMarriage(before, { ...action, cardId: source.cards[0].id, targetCardId: target.cards[0].id })).toThrow('target group must stay valid');
    expect(() => playMarriage(before, { ...action, targetCardId: source.cards[0].id })).toThrow('Choose a card from the target group');
    expect(() => playMarriage(before, { ...action, targetCardId: source.cards[0].id, toGroupIndex: 0 })).toThrow('Choose two different final groups');
    expect(before.players[0].finalGroups).toEqual([source, target]);
  });

  it.each([false, true])('moves a card atomically between final groups (after draw: %s)', afterDraw => {
    const grouped = withAdjacentFinalGroups();
    const before = afterDraw ? playMarriage(grouped, { type: 'draw', source: 'stock' }) : grouped;
    const player = before.players[0];
    const [source, target] = player.finalGroups;
    const moved = source.cards[3];
    const after = playMarriage(before, { type: 'move-final', fromGroupIndex: 0, toGroupIndex: 1, cardId: moved.id });
    expect(after.players[0].finalGroups).toEqual([
      { cards: source.cards.slice(0, 3), kind: 'pure-sequence' },
      { cards: [...target.cards, moved], kind: 'pure-sequence' },
    ]);
    expect(after.players[0].hand).toBe(player.hand);
    expect(after.players[0].openingGroups).toBe(player.openingGroups);
    expect(after.players[1]).toBe(before.players[1]);
    expect(after.hasDrawn).toBe(before.hasDrawn);
    expect(after.drawnCardId).toBe(before.drawnCardId);
    expect(after.currentPlayer).toBe(before.currentPlayer);
    expect(before.players[0].finalGroups).toEqual([source, target]);
  });

  it('rejects transfers that would break either group or use the same group', () => {
    const before = withAdjacentFinalGroups();
    const [source, target] = before.players[0].finalGroups;
    const action = { type: 'move-final', fromGroupIndex: 0, toGroupIndex: 1 } as const;
    expect(() => playMarriage(before, { ...action, cardId: source.cards[1].id })).toThrow('original group must stay valid');
    expect(() => playMarriage(before, { ...action, cardId: source.cards[0].id })).toThrow('does not fit the target group');
    expect(() => playMarriage(before, { ...action, toGroupIndex: 0, cardId: source.cards[3].id })).toThrow('two different final groups');
    expect(before.players[0].finalGroups).toEqual([source, target]);
  });

  it('returns one card and preserves a valid remainder and the maal score', () => {
    const maalCard = card('9', 'diamonds', 2);
    const before = withFinalGroup(maalCard);
    const group = before.players[0].finalGroups[0];
    const returned = group.cards[3];
    const after = playMarriage(before, { type: 'return-final', groupIndex: 0, cardId: returned.id });
    expect(after.players[0].hand).toEqual([...before.players[0].hand, returned]);
    expect(after.players[0].finalGroups).toEqual([{ cards: group.cards.slice(0, 3), kind: 'pure-sequence' }]);
    expect(before.players[0].finalGroups).toEqual([group]);
    expect(scorePlayerMaal(after.players[0], maalCard)).toEqual(scorePlayerMaal(before.players[0], maalCard));
  });

  it('returns the entire group if the remainder is invalid or the group itself is selected', () => {
    const before = withFinalGroup();
    const group = before.players[0].finalGroups[0];
    for (const cardId of [group.cards[1].id, undefined]) {
      const after = playMarriage(before, { type: 'return-final', groupIndex: 0, cardId });
      expect(after.players[0].hand).toEqual([...before.players[0].hand, ...group.cards]);
      expect(after.players[0].openingGroups).toBe(before.players[0].openingGroups);
      expect(after.players[0].finalGroups).toEqual([]);
      expect(after.players[1]).toBe(before.players[1]);
      expect(after.stock).toBe(before.stock);
      expect(after.discardPile).toBe(before.discardPile);
    }
  });

  it('keeps draw and discard timing, and rejects edits to other cards or closed rounds', () => {
    const before = withFinalGroup();
    const action = { type: 'return-final', groupIndex: 0 } as const;
    expect(() => playMarriage(before, { ...action, groupIndex: 1 })).toThrow('Choose a final group');
    expect(() => playMarriage(before, { ...action, cardId: before.players[0].openingGroups[0].cards[0].id })).toThrow('Choose a card from this final group');
    expect(() => playMarriage({ ...before, currentPlayer: 1 }, action)).toThrow('See maal');
    expect(() => playMarriage({ ...before, winnerId: 0 }, action)).toThrow('Round finished');
    const drawn = playMarriage(before, { type: 'draw', source: 'stock' });
    const after = playMarriage(drawn, action);
    expect(after.currentPlayer).toBe(0);
    expect(after.hasDrawn).toBe(true);
    expect(after.drawnCardId).toBe(drawn.drawnCardId);
    expect(() => playMarriage(after, { type: 'win' })).toThrow('Group all cards');
    const regrouped = playMarriage(after, { type: 'group', ids: before.players[0].finalGroups[0].cards.map(card => card.id) });
    expect(regrouped.players[0].finalGroups).toEqual(before.players[0].finalGroups);
    expect(regrouped.drawnCardId).toBe(drawn.drawnCardId);
    expect(playMarriage(regrouped, { type: 'discard', id: drawn.drawnCardId! }).currentPlayer).toBe(1);
  });

  function readyToDraw() {
    let round = withFinalGroup();
    for (const cards of [round.players[0].hand.slice(0, 3), round.players[0].hand.slice(3, 6)]) {
      round = playMarriage(round, { type: 'group', ids: cards.map(card => card.id) });
    }
    return round;
  }

  it.each(['stock', 'discard'] as const)('uses a %s draw to complete a group and declare that turn', source => {
    const drawnCard = card('6', 'spades');
    const lastCard = card('9', 'diamonds');
    let round = readyToDraw();
    round = playMarriage(round, { type: 'return-final', groupIndex: 0, cardId: lastCard.id });
    const stock = round.stock.filter(card => card.id !== drawnCard.id);
    round = source === 'stock'
      ? { ...round, stock: [drawnCard, ...stock] }
      : { ...round, stock, discardPile: [...round.discardPile, drawnCard] };
    const drawn = playMarriage(round, { type: 'draw', source });
    const group = [card('4', 'spades'), card('5', 'spades'), drawnCard];
    const grouped = playMarriage(drawn, { type: 'group', ids: group.map(card => card.id) });
    expect(grouped.currentPlayer).toBe(round.currentPlayer);
    expect(grouped.hasDrawn).toBe(true);
    expect(grouped.drawnCardId).toBe(drawnCard.id);
    expect(grouped.players[0].hand).toEqual([lastCard]);
    expect(grouped.players[0].finalGroups.at(-1)?.cards).toEqual(group);
    const won = playMarriage(grouped, { type: 'win' }, { balances: [100, 100], stake: 2 });
    expect(won.winnerId).toBe(0);
    expect(won.discardPile.at(-1)).toEqual(lastCard);
    expect(won.result?.reduce((sum, row) => sum + row.change, 0)).toBe(0);
  });

  it('reserves one loose card for the discard after drawing', () => {
    const round = readyToDraw();
    const drawnCard = card('6', 'spades');
    const drawn = playMarriage({ ...round, stock: [drawnCard, ...round.stock.filter(card => card.id !== drawnCard.id)] }, { type: 'draw', source: 'stock' });
    expect(() => playMarriage(drawn, { type: 'group', ids: drawn.players[0].hand.map(card => card.id) })).toThrow('Leave one card loose to discard');
    expect(drawn.players[0].hand).toHaveLength(3);
  });

  it('adds a drawn card directly to a valid existing final group', () => {
    const before = withFinalGroup();
    const drawnCard = card('10', 'diamonds');
    const drawn = playMarriage({ ...before, stock: [drawnCard, ...before.stock.filter(item => item.id !== drawnCard.id)] }, { type: 'draw', source: 'stock' });
    const action = { type: 'extend-final', groupIndex: 0, cardId: drawnCard.id } as const;
    const extended = playMarriage(drawn, action);
    expect(extended.players[0].finalGroups[0].cards).toEqual([...before.players[0].finalGroups[0].cards, drawnCard]);
    expect(extended.players[0].hand).toEqual(before.players[0].hand);
    expect(extended.players[0].openingGroups).toBe(before.players[0].openingGroups);
    expect(extended.drawnCardId).toBe(drawnCard.id);
    expect(extended.hasDrawn).toBe(true);
    expect(() => playMarriage(extended, action)).toThrow('Choose a card from your hand');
    expect(() => playMarriage(drawn, { ...action, cardId: card('4', 'spades').id })).toThrow('does not fit');
    expect(() => playMarriage({ ...drawn, players: [{ ...drawn.players[0], hand: [drawnCard] }, drawn.players[1]] }, action))
      .toThrow('Leave one card loose to discard');
  });

  it('exchanges a loose card and a final-group card in place', () => {
    const joker = card('K', 'clubs', 2);
    const before = withFinalGroup(undefined, [card('J', 'hearts'), joker, card('Q', 'hearts')]);
    const player = before.players[0];
    const group = player.finalGroups[0];
    const returned = group.cards[3];
    const action = { type: 'swap-hand-final', groupIndex: 0, cardId: joker.id, targetCardId: returned.id } as const;
    const after = playMarriage(before, action);
    const expectedHand = player.hand.map(card => card.id === joker.id ? returned : card);
    expect(after.players[0]).toEqual({
      ...player, hand: expectedHand, finalGroups: [{ cards: [...group.cards.slice(0, 3), joker], kind: 'dirty-sequence' }],
    });
    expect(after.players[1]).toBe(before.players[1]);
    expect(after.stock).toBe(before.stock);
    expect(after.discardPile).toBe(before.discardPile);
    expect(() => playMarriage(before, { ...action, cardId: player.hand[0].id })).toThrow('target group must stay valid');
    expect(() => playMarriage(before, { ...action, targetCardId: player.hand[0].id })).toThrow('Choose a card from the target group');
    expect(before.players[0].hand[1]).toBe(joker);
    expect(before.players[0].finalGroups[0]).toBe(group);
  });

  it('can swap the last loose card after drawing and declare with the returned card', () => {
    const initial = readyToDraw();
    const last = card('9', 'diamonds');
    const returned = card('6', 'diamonds');
    const drawnCard = card('6', 'spades');
    const round = playMarriage(initial, { type: 'return-final', groupIndex: 0, cardId: last.id });
    const drawn = playMarriage({ ...round, stock: [drawnCard, ...round.stock.filter(item => item.id !== drawnCard.id)] },
      { type: 'draw', source: 'stock' });
    const ready = playMarriage(drawn, {
      type: 'group', ids: [card('4', 'spades').id, card('5', 'spades').id, drawnCard.id],
    });
    expect(ready.players[0].hand).toEqual([last]);
    const swapped = playMarriage(ready, {
      type: 'swap-hand-final', groupIndex: 0, cardId: last.id, targetCardId: returned.id,
    });
    expect(swapped.players[0].hand).toEqual([returned]);
    expect(swapped.hasDrawn).toBe(true);
    expect(swapped.drawnCardId).toBe(drawnCard.id);
    const won = playMarriage(swapped, { type: 'win' });
    expect(won.winnerId).toBe(0);
    expect(won.discardPile.at(-1)).toBe(returned);
  });
});
