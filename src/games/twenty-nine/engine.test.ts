import { describe, expect, it } from 'vitest';
import { createFlashDeck } from '../flash/engine';
import { choose29, LEVELS_29, observe29 } from './computer';
import { canAsk29, canShowPair29, createRound29, legalCards29, play29, winningPlay, type Round29 } from './engine';

const names = ['A', 'B', 'C', 'D'];
const deck = createFlashDeck();
const card = (suit: string, rank: string) => deck.find(card => card.suit === suit && card.rank === rank)!;

function startPlay(bid = 20, dealer = 3) {
  const first = createRound29(names, dealer);
  const auction = play29(first, { type: 'bid', value: bid });
  const won = [1, 2, 3].reduce(round => play29(round, { type: 'pass' }), auction);
  return play29(won, { type: 'trump', suit: 'clubs' });
}

function hand(round: Round29, seat: number, cards: ReturnType<typeof card>[]) {
  return { ...round, current: seat, players: round.players.map(player => player.id === seat ? { ...player, hand: cards } : player) };
}

function finishLast(round: Round29, scores: [number, number], points: [number, number], revealed: boolean) {
  const ace = card('hearts', 'A');
  return play29(hand({
    ...round, scores, points, revealed,
    history: Array.from({ length: 7 }, () => ({ winner: 1, points: 0, cards: [], trumpActive: false })),
    trick: [{ playerId: 1, card: card('hearts', '7') }, { playerId: 2, card: card('hearts', 'K') },
      { playerId: 3, card: card('hearts', '8') }],
  }, 0, [ace]), { type: 'play', id: ace.id });
}

describe('29 partnership rules', () => {
  it('deals two disjoint batches, lets early passers bid again, and forces the dealer to take an unopened auction', () => {
    const start = createRound29(names, 3);
    const firstPass = play29(start, { type: 'pass' });
    let round = play29(firstPass, { type: 'bid', value: 16 });
    expect(() => play29(round, { type: 'bid', value: 16 })).toThrow();
    round = play29(play29(round, { type: 'pass' }), { type: 'pass' });
    expect(round.current).toBe(0);
    expect(play29(round, { type: 'bid', value: 28 }).contract?.bidder).toBe(0);
    const forced = [1, 2, 3].reduce(round => play29(round, { type: 'pass' }), start);
    expect(forced).toMatchObject({ phase: 'trump', current: 3, contract: { bidder: 3, bid: 16 } });
    expect(forced.players.map(player => player.hand.length)).toEqual([4, 4, 4, 4]);
    const dealt = play29(forced, { type: 'trump', suit: 'hearts' });
    expect(dealt.current).toBe(0);
    expect(dealt.players.map(player => player.hand.length)).toEqual([8, 8, 8, 8]);
    expect(new Set(dealt.players.flatMap(player => player.hand.map(card => card.id))).size).toBe(32);
    expect(observe29(dealt)).not.toHaveProperty('remaining');
    expect(observe29(dealt)).not.toHaveProperty('players');
    expect(observe29(dealt).trump).toBeUndefined();
    expect(observe29({ ...dealt, current: 1 }).trump).toBeUndefined();
    expect(observe29({ ...dealt, current: 3 }).trump).toBe('hearts');
  });

  it('only reveals on a void, forces the asker to trump, and activates earlier cards in the same trick', () => {
    const trick = [{ playerId: 0, card: card('hearts', 'J') }, { playerId: 1, card: card('clubs', '9') }];
    const next = { ...startPlay(), trick };
    const follow = hand(next, 2, [card('hearts', '7'), card('spades', 'A')]);
    expect(canAsk29(follow)).toBe(false);
    expect(legalCards29(follow)).toEqual([card('hearts', '7')]);
    const voidHand = hand(next, 2, [card('clubs', '7'), card('spades', 'A')]);
    expect(legalCards29(voidHand)).toHaveLength(2);
    expect(winningPlay(trick).playerId).toBe(0);
    const asked = play29(voidHand, { type: 'ask' });
    expect(legalCards29(asked)).toEqual([card('clubs', '7')]);
    const played = play29(asked, { type: 'play', id: card('clubs', '7').id });
    expect(played.askedBy).toBeUndefined();
    const last = hand(played, 3, [card('hearts', 'A')]);
    const won = play29(last, { type: 'play', id: card('hearts', 'A').id });
    expect(won.history[0]).toMatchObject({ winner: 1, points: 6, trumpActive: true });
    expect(won.points).toEqual([0, 6]);
  });

  it('respects the trump-pair gate and adjusts the contract once', () => {
    const round = startPlay(26);
    const prior = { winner: 1, points: 0, cards: [], trumpActive: false };
    const pair = [card('clubs', 'K'), card('clubs', 'Q')];
    const waiting = hand({ ...round, revealed: true, history: [prior] }, 1, pair);
    expect(canShowPair29(waiting)).toBe(false);
    const ready = { ...waiting, history: [{ ...prior, trumpActive: true }] };
    expect(canShowPair29(ready)).toBe(true);
    const shown = play29(ready, { type: 'pair' });
    expect(shown.contract?.target).toBe(28);
    expect(shown.points).toEqual(round.points);
    expect(canShowPair29(shown)).toBe(false);
    const bidder = hand({ ...round, revealed: true, history: [{ ...prior, winner: 2, trumpActive: true }] }, 2, pair);
    expect(play29(bidder, { type: 'pair' }).contract?.target).toBe(22);
  });

  it('scores only the bidder’s team and voids an unrevealed deal', () => {
    const round = startPlay();
    expect(finishLast(round, [5, 2], [19, 8], true)).toMatchObject({ scores: [6, 2], result: { change: 1, matchWinner: 0 } });
    expect(finishLast(round, [-5, 2], [18, 9], true)).toMatchObject({ scores: [-6, 2], result: { change: -1, matchWinner: 1 } });
    expect(finishLast(round, [5, -5], [19, 8], false)).toMatchObject({ scores: [5, -5], result: { change: 0 } });
  });

  it.each(LEVELS_29)('completes a full deal with %s computer decisions', difficulty => {
    let round = createRound29(names, 2, [0, 0], () => .63);
    for (let i = 0; i < 90 && !round.result; i++) round = play29(round, choose29(observe29(round), difficulty, () => .42));
    expect(round.result).toBeDefined();
    expect(round.history).toHaveLength(8);
    expect(round.points.reduce((a, b) => a + b)).toBe(28);
    expect(round.players.every(player => player.hand.length === 0)).toBe(true);
  });
});
