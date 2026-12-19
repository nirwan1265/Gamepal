import { describe, expect, it } from 'vitest';
import { createMarriageDeck, type MarriageRank, type MarriageSuit } from './deck';
import { availableStockCount, createRound, drawableStockCount, editMarriageGroups, nextMarriageSeat, playMarriage, prepareMarriagePlay, restoreFinalGroupEdit, type Round } from './engine';
import { describeTransfer } from './presentation';
import { DUBLI_WIN_BONUS, scorePlayerMaal } from './scoring';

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

describe('Marriage opening and Dubli routes', () => {
  it('deals and starts one seat to the left in each successive round, including the wrap', () => {
    const names = ['A', 'B', 'C', 'D', 'E'];
    const initial = createRound(names, () => 0);
    let first = initial.firstPlayer!;
    for (let turn = 1; turn <= names.length; turn++) {
      first = nextMarriageSeat(first, names.length);
      const next = createRound(names, () => 0, first);
      expect(next.currentPlayer).toBe(turn % names.length);
      expect(next.players[first].hand).toEqual(initial.players[0].hand);
      expect(next.players.map(player => player.name)).toEqual(names);
    }
  });

  it('lets the first eligible player cut any stock position and reserves that exact card once', () => {
    const base = withFinalGroup();
    const eligible = { ...base.players[0], hasSeenMaal: false, finalGroups: [] };
    const round = { ...base, players: [eligible, { ...eligible, id: 1 }], maalCard: undefined };
    const cut = prepareMarriagePlay(round, { type: 'see-maal' });
    if (!('choose' in cut)) throw Error('Expected a cut');
    expect(cut.count).toBe(round.stock.length);
    expect(() => cut.choose(cut.count)).toThrow('Invalid maal');
    expect(() => cut.choose(-1)).toThrow('Invalid maal');
    for (const index of [0, 27, cut.count - 1]) {
      const selected = cut.choose(index);
      expect(selected.maalCard).toBe(round.stock[index]);
      expect(selected.stock.at(-1)).toBe(selected.maalCard);
      expect(selected.stock.slice(0, -1)).toEqual(round.stock.filter((_, i) => i !== index));
      expect(drawableStockCount(selected)).toBe(cut.count - 1);
      expect(selected.players[1].hasSeenMaal).toBe(false);
      const second = prepareMarriagePlay({ ...selected, currentPlayer: 1 }, { type: 'see-maal' });
      expect(second).toMatchObject({ maalCard: selected.maalCard, stock: selected.stock });
    }
  });

  it('reveals late maal only after that player discards, including the first shared Tiplu', () => {
    const fixture = withFinalGroup();
    const opener = fixture.players[0];
    const round = { ...fixture, maalCard: undefined, players: [
      { ...opener, hand: [...opener.hand, ...opener.finalGroups.flatMap(group => group.cards)], finalGroups: [], hasSeenMaal: false, hasDiscarded: true },
      fixture.players[1],
    ] };
    expect(() => playMarriage(round, { type: 'see-maal' })).toThrow('Discard a card');
    const draw = playMarriage(round, { type: 'draw', source: 'stock' });
    expect(() => playMarriage(draw, { type: 'see-maal' })).toThrow('Discard a card');
    expect(prepareMarriagePlay(draw, { type: 'discard', id: draw.drawnCardId! })).toMatchObject({ count: draw.stock.length });
    const after = playMarriage(draw, { type: 'discard', id: draw.drawnCardId! }, { randomIndex: () => 0 });
    expect(after.players[0].hasSeenMaal).toBe(true);
    expect(after.maalCard).toBe(draw.stock[0]);
    expect(after.currentPlayer).toBe(1);
    expect(after.handVisible).toBe(false);
  });

  it.each([false, true])('restages previously shown cards and wins from the eighth Dubli pair (draw first: %s)', drawFirst => {
    const pairs = (['A', '2', '3', '4', '6', '7', '8', '9'] as const)
      .map(rank => [card(rank, 'clubs'), card(rank, 'clubs', 2)]);
    const firstGroup = pairs.slice(0, 3).map(pair => pair[0]);
    const tiplu = card('Q', 'hearts');
    const spares = [card('5', 'hearts'), card('6', 'hearts'), card('Q', 'hearts', 2), card('J', 'hearts'), card('2', 'diamonds')];
    const hand = [...pairs.flat(), ...spares];
    const round = createRound(['A', 'B'], () => 0);
    const rest = deck.filter(card => !hand.includes(card) && card !== tiplu);
    let game: Round = { ...round,
      players: [{ ...round.players[0], hand: hand.filter(card => !firstGroup.includes(card)), hasSeenMaal: true, openingGroups: [
        { cards: firstGroup, kind: 'pure-sequence', isInitialTunnella: false },
      ] }, { ...round.players[1], hand: rest.slice(0, 21) }],
      stock: [...rest.slice(22), tiplu], discardPile: [rest[21]], maalCard: tiplu,
    };
    game = playMarriage(game, { type: 'toggle-dubli' });
    expect(game.players[0].hand).toHaveLength(21);
    expect(game.players[0].openingGroups).toHaveLength(0);
    expect(() => playMarriage(game, { type: 'group', ids: [pairs[0][0].id, spares[2].id] })).toThrow('same rank and suit');
    const addPair = (state: Round, cards: typeof pairs[number]) => playMarriage(state, { type: 'group', ids: cards.map(card => card.id) });
    for (const pair of pairs.slice(0, 7)) game = addPair(game, pair);
    game = playMarriage(game, { type: 'return-dubli', groupIndex: 0 });
    expect(game.players[0].hand).toEqual(expect.arrayContaining(pairs[0]));
    game = addPair(game, pairs[0]);
    if (drawFirst) {
      game = playMarriage(game, { type: 'draw', source: 'stock' });
      expect(() => playMarriage(game, { type: 'win' })).toThrow('Lay down eight Dubli pairs');
    }
    const action = { type: 'group', ids: pairs[7].map(card => card.id) } as const;
    expect(() => editMarriageGroups({ ...game, currentPlayer: 1 }, 0, action)).toThrow('Wait for your turn');
    const won = playMarriage(game, action);
    expect(won.winnerId).toBe(0);
    expect(won.currentPlayer).toBe(0);
    expect(won.players[0].dublis).toHaveLength(8);
    expect(won.players[0].hand).toEqual(drawFirst ? [...spares, rest[22]] : spares);
    expect(won.discardPile).toBe(game.discardPile);
    expect(won.result![0].maalPoints).toBe(scorePlayerMaal(won.players[0], tiplu).total);
    expect(won.result![0].dubliPoints).toBe(DUBLI_WIN_BONUS);
    const motion = describeTransfer({ ...game, handVisible: true }, won, action, true);
    expect(motion?.flights.map(flight => [flight.to, flight.card])).toEqual(pairs[7].map(card => ['group-stack:0:7', card]));
  });

  it('settles eight pairs at once and reveals Tiplu when the winner has yet to see maal', () => {
    const pairs = (['A', '2', '3', '4', '5', '6', '7', '8'] as const).flatMap(rank => [card(rank, 'clubs'), card(rank, 'clubs', 2)]);
    const initial = createRound(['A', 'B'], () => 0);
    const rest = deck.filter(card => !pairs.includes(card));
    const round = { ...initial, players: [
      { ...initial.players[0], hand: [...pairs, ...rest.slice(0, 5)], dubli: true, hasDiscarded: true },
      { ...initial.players[1], hand: rest.slice(5, 26) },
    ], stock: rest.slice(27), discardPile: [rest[26]] };
    const won = playMarriage(round, { type: 'group', ids: pairs.map(card => card.id) }, { randomIndex: () => 1 });
    expect(won.winnerId).toBe(0);
    expect(won.maalCard).toBe(round.stock[1]);
    expect(won.players[0].hasSeenMaal).toBe(true);
    expect(won.discardPile).toBe(round.discardPile);
  });

  it('requires seven staged pairs before the Dubli maal reveal', () => {
    const start = createRound(['A', 'B'], () => 0);
    let round = playMarriage(start, { type: 'toggle-dubli' });
    const pairs = (['A', '2', '3', '4', '5', '6', '7'] as const).map(rank => [card(rank, 'clubs'), card(rank, 'clubs', 2)]);
    const hand = pairs.flat();
    const rest = deck.filter(card => !hand.includes(card));
    round = { ...round, players: [{ ...round.players[0], hand }, { ...round.players[1], hand: rest.slice(0, 21) }],
      stock: rest.slice(22), discardPile: [rest[21]] };
    for (const pair of pairs.slice(0, 6)) round = playMarriage(round, { type: 'group', ids: pair.map(card => card.id) });
    expect(() => playMarriage(round, { type: 'see-maal' })).toThrow('seven Dubli pairs');
    round = playMarriage(round, { type: 'group', ids: pairs[6].map(card => card.id) });
    expect(playMarriage(round, { type: 'see-maal' }).players[0].hasSeenMaal).toBe(true);
  });

  it('lays down all seven selected Dubli pairs in one action after a draw', () => {
    const pairs = (['A', '2', '3', '4', '5', '6', '7'] as const).map(rank => [card(rank, 'clubs'), card(rank, 'clubs', 2)]);
    const cards = pairs.flat();
    const rest = deck.filter(card => !cards.includes(card));
    const initial = createRound(['A', 'B'], () => 0);
    const player = { ...initial.players[0], hand: [...cards, ...rest.slice(0, 7)], dubli: true };
    const round = playMarriage({ ...initial, players: [player, { ...initial.players[1], hand: rest.slice(7, 28) }],
      stock: rest.slice(29), discardPile: [rest[28]] }, { type: 'draw', source: 'stock' });
    const selection = [...pairs.map(pair => pair[0]), ...pairs.map(pair => pair[1])].map(card => card.id);
    expect(() => playMarriage(round, { type: 'group', ids: selection.slice(1) })).toThrow('complete Dubli pairs');
    expect(round.players[0].hand).toHaveLength(22);
    expect(round.players[0].dublis).toBeUndefined();
    const grouped = playMarriage(round, { type: 'group', ids: selection });
    const motion = describeTransfer({ ...round, handVisible: true }, grouped, { type: 'group', ids: selection }, true);
    expect(motion?.flights.map(flight => flight.to)).toEqual(pairs.flatMap((pair, i) => pair.map(() => `group-stack:0:${i}`)));
    expect(grouped.players[0].dublis).toEqual(pairs);
    expect(grouped.players[0].hand).toHaveLength(8);
    expect(grouped.discardPile).toBe(round.discardPile);
    expect(grouped.currentPlayer).toBe(round.currentPlayer);
    expect(playMarriage(grouped, { type: 'see-maal' }).players[0].hasSeenMaal).toBe(true);
  });
});

describe('Marriage stock recycling', () => {
  it.each([false, true])('refills after the last stock draw and discard (reserved Tiplu: %s)', hasTiplu => {
    const round = hasTiplu ? withFinalGroup() : createRound(['A', 'B'], () => 0);
    const lastStock = round.stock[0];
    const reserve = round.maalCard ? [round.maalCard] : [];
    const recycled = [...round.discardPile, ...round.stock.slice(1, round.stock.length - reserve.length)];
    const before = { ...round, stock: [lastStock, ...reserve], discardPile: recycled };
    const drawn = playMarriage(before, { type: 'draw', source: 'stock' });
    expect(drawn.drawnCardId).toBe(lastStock.id);
    expect(drawableStockCount(drawn)).toBe(0);
    const after = playMarriage(drawn, { type: 'discard', id: lastStock.id }, { random: () => 0 });
    expect(after.discardPile).toEqual([lastStock]);
    expect(after.stock).toEqual([...recycled.slice(1), recycled[0], ...reserve]);
    expect(after.maalCard).toBe(round.maalCard);
    expect(after.currentPlayer).toBe(1);
    expect(after.hasDrawn).toBe(false);
    expect(playMarriage(after, { type: 'draw', source: 'stock' }).drawnCardId).toBe(recycled[1].id);
    expect(playMarriage(after, { type: 'draw', source: 'discard' }).drawnCardId).toBe(lastStock.id);
  });

  it('can refill from an already depleted stock without drawing or replacing the Tiplu', () => {
    const round = withFinalGroup();
    const stock = [round.maalCard!];
    const discardPile = [...round.discardPile, ...round.stock.slice(0, -1)];
    const empty = { ...round, stock, discardPile };
    const available = availableStockCount(empty);
    const drawn = playMarriage(empty, { type: 'draw', source: 'stock' }, { random: () => 0 });
    expect(drawableStockCount(drawn)).toBe(available - 1);
    expect(drawn.drawnCardId).toBe(discardPile[1].id);
    expect(drawn.discardPile).toEqual(discardPile.slice(-1));
    expect(drawn.stock.at(-1)).toBe(round.maalCard);
    const ids = [...drawn.stock, ...drawn.discardPile, ...drawn.players.flatMap(player => [
      ...player.hand, ...[...player.openingGroups, ...player.finalGroups].flatMap(group => group.cards),
    ])].map(item => item.id);
    expect(ids.sort()).toEqual(deck.map(item => item.id).sort());

    const topOnly = { ...empty, discardPile: discardPile.slice(-1) };
    expect(availableStockCount(topOnly)).toBe(0);
    expect(() => playMarriage(topOnly, { type: 'draw', source: 'stock' })).toThrow('That pile is empty.');
    expect(playMarriage(topOnly, { type: 'draw', source: 'discard' }).drawnCardId).toBe(discardPile.at(-1)?.id);
  });

  it('can pick the first Tiplu from recycled stock after the last stock draw', () => {
    const round = withFinalGroup();
    const lastStock = round.stock[0];
    const player = round.players[0];
    const before = {
      ...round,
      maalCard: undefined,
      players: [{ ...player, hand: [...player.hand, ...player.finalGroups[0].cards], finalGroups: [], hasSeenMaal: false }, round.players[1]],
      stock: [lastStock],
      discardPile: [...round.discardPile, ...round.stock.slice(1)],
    };
    const drawn = playMarriage(before, { type: 'draw', source: 'stock' });
    const revealed = playMarriage(drawn, { type: 'see-maal' }, { random: () => 0, randomIndex: () => 0 });
    expect(revealed.maalCard).toBe(before.discardPile[1]);
    expect(revealed.stock.at(-1)).toBe(revealed.maalCard);
    expect(revealed.discardPile).toEqual(before.discardPile.slice(-1));
    expect(revealed.drawnCardId).toBe(lastStock.id);
    expect(revealed.hasDrawn).toBe(true);
  });
});

describe('editable Marriage final groups', () => {
  it.each([3, 4])('declares with a four-card joker trial after 4+%s+3 opening cards', openingLength => {
    const opening = [
      [card('A', 'hearts'), card('2', 'hearts'), card('3', 'hearts'), card('4', 'hearts')],
      [card('A', 'diamonds'), card('2', 'diamonds'), card('3', 'diamonds'), card('4', 'diamonds')].slice(0, openingLength),
      [card('A', 'clubs'), card('2', 'clubs'), card('3', 'clubs')],
    ];
    const final = [
      [card('7', 'clubs'), card('7', 'hearts'), card('7', 'spades'), card('5', 'hearts')],
      [card('9', 'diamonds'), card('10', 'diamonds'), card('J', 'diamonds'), card('Q', 'diamonds')].slice(0, 7 - openingLength),
      [card('8', 'spades'), card('9', 'spades'), card('10', 'spades')],
    ];
    const hand = [...opening.flat(), ...final.flat()];
    const rest = deck.filter(item => !hand.includes(item));
    const tiplu = card('5', 'clubs');
    const shuffled = [tiplu, ...rest.filter(item => item !== tiplu)];
    let round = createRound(['A', 'B'], () => 0);
    round = { ...round, players: [{ ...round.players[0], hand }, { ...round.players[1], hand: shuffled.slice(-21) }],
      stock: shuffled.slice(0, -22), discardPile: shuffled.slice(-22, -21) };
    expect(hand).toHaveLength(21);
    for (const group of opening) round = playMarriage(round, { type: 'group', ids: group.map(item => item.id) });
    round = playMarriage(round, { type: 'see-maal' });
    round = playMarriage(round, { type: 'draw', source: 'stock' });
    for (const group of final) round = playMarriage(round, { type: 'group', ids: group.map(item => item.id) });
    expect(round.players[0].finalGroups[0].kind).toBe('dirty-trial');
    expect(round.players[0].hand.map(item => item.id)).toEqual([round.drawnCardId]);
    expect(playMarriage(round, { type: 'win' }).winnerId).toBe(0);
  });

  it('edits the private hand during a computer draw and restores the edit across later turns', () => {
    const before = playMarriage({ ...withFinalGroup(), currentPlayer: 1 }, { type: 'draw', source: 'stock' });
    const player = before.players[0];
    const edited = editMarriageGroups(before, 0, { type: 'return-final', groupIndex: 0 });
    expect(edited).toEqual({ ...before, players: [expect.objectContaining({ finalGroups: [] }), before.players[1]] });
    expect(scorePlayerMaal(edited.players[0], before.maalCard!)).toEqual(scorePlayerMaal(player, before.maalCard!));
    expect(() => editMarriageGroups(before, 1, { type: 'return-final', groupIndex: 0 })).toThrow('See maal');
    const afterTurn = playMarriage(edited, { type: 'discard', id: before.drawnCardId! });
    const drawn = playMarriage(afterTurn, { type: 'draw', source: 'stock' });
    const restored = restoreFinalGroupEdit(drawn, before, edited, 0)!;
    expect(restored.players[0].finalGroups).toBe(player.finalGroups);
    expect(restored.players[0].hand).toEqual([...player.hand, drawn.players[0].hand.at(-1)]);
    expect(restored.players[1]).toBe(drawn.players[1]);
    expect(restored.stock).toBe(drawn.stock);
    expect(restoreFinalGroupEdit(restored, drawn, restored, 0)?.players).toEqual(drawn.players);
  });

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

it('prepares and returns opening groups during another seat’s draw without seeing maal', () => {
  const game = createRound(['You', 'Bot'], () => 0, 1);
  const sets = (['A', '2', '3'] as const).map(rank => [1, 2, 3].map(copy => card(rank, 'clubs', copy)));
  const rest = deck.filter(c => !sets.flat().includes(c));
  const hand = [...sets.flat(), ...rest.splice(0, 12)];
  game.players[0] = { ...game.players[0], hand, dealtCardIds: hand.map(c => c.id) };
  game.players[1].hand = rest.splice(0, 21);
  game.players[1].dealtCardIds = game.players[1].hand.map(c => c.id);
  game.discardPile = rest.splice(0, 1);
  game.stock = rest;
  const before = playMarriage(game, { type: 'draw', source: 'stock' });
  let prepared = before;
  for (const set of sets) prepared = editMarriageGroups(prepared, 0, { type: 'group', ids: set.map(c => c.id) });
  expect(prepared.players[0].openingGroups.every(group => group.isInitialTunnella)).toBe(true);
  expect(prepared.players[0].hasSeenMaal).toBe(false);
  expect(prepared).toEqual({ ...before, players: [prepared.players[0], before.players[1]] });
  const undone = editMarriageGroups(prepared, 0, { type: 'return-opening', groupIndex: 1 });
  expect(undone.players[0].hand).toEqual([...hand.slice(9), ...sets[1]]);
  const dubli = editMarriageGroups(undone, 0, { type: 'toggle-dubli' });
  expect(dubli.players[0].hand).toHaveLength(21);
  const pair = editMarriageGroups(dubli, 0, { type: 'group', ids: sets[0].slice(0, 2).map(c => c.id) });
  expect(pair.players[0].dublis).toHaveLength(1);
  expect(pair.players[1]).toBe(before.players[1]);
  const next = playMarriage(prepared, { type: 'discard', id: before.drawnCardId! });
  const shown = playMarriage(next, { type: 'see-maal' });
  expect(shown.players[0].hasSeenMaal).toBe(true);
  expect(() => playMarriage(shown, { type: 'return-opening', groupIndex: 0 })).toThrow('unshown');
});
