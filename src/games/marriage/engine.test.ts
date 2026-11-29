import { describe, expect, it } from 'vitest';
import { createMarriageDeck, type MarriageRank, type MarriageSuit } from './deck';
import { createRound, playMarriage, type Round } from './engine';
import { scorePlayerMaal } from './scoring';

const deck = createMarriageDeck();
const card = (rank: MarriageRank, suit: MarriageSuit, copy = 1) => deck.find(item =>
  item.rank === rank && item.suit === suit && item.deck === copy)!;

function withFinalGroup(maalCard = card('K', 'clubs')): Round {
  const openingGroups = (['hearts', 'clubs', 'spades'] as const).map(suit => ({
    cards: (['A', '2', '3'] as const).map(rank => card(rank, suit)),
    kind: 'pure-sequence' as const,
    isInitialTunnella: false,
  }));
  const group = { cards: (['6', '7', '8', '9'] as const).map(rank => card(rank, 'diamonds')), kind: 'pure-sequence' as const };
  const loose = [
    card('J', 'hearts'), card('Q', 'hearts'), card('K', 'hearts'), card('4', 'clubs'),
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
    expect(() => playMarriage(after, { type: 'group', ids: [] })).toThrow('before drawing');
    expect(() => playMarriage(after, { type: 'win' })).toThrow('Group all cards');
    expect(playMarriage(after, { type: 'discard', id: drawn.drawnCardId! }).currentPlayer).toBe(1);
  });
});
