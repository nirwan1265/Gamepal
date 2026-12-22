import { expect, it } from 'vitest';
import { applyMove, automatic, collect, cuts, prepareDeck, shuffles, stack, validPlan, type Move } from './deckPrep';
import { betweenPickup, callBreakPickup, flashPickup, jokerPickup, kittiPickup, marriagePickup, pairsPickup, pickup29 } from './deckPickup';
import { createFlashDeck } from './flash/engine';
import { createFlashRound } from './flash/table';
import { dealKitti } from './kitti/engine';
import { createMarriageDeck } from './marriage/deck';
import { createRound } from './marriage/engine';
import { createCallBreakRound, playCallBreak } from './callbreak/table';
import { observeCallBreak, chooseCallBreakAction } from './callbreak/computer';
import { createRound29, deck29, play29 } from './twenty-nine/engine';
import { choose29, observe29 } from './twenty-nine/computer';
import { deal, pairDeck } from './drawpairs/engine';
import { advance, bet, playable, start } from './inbetween/engine';
import { createJokerDeck } from './joker/engine';
import { createJokerGame } from './joker/table';

const names = ['A', 'B', 'C', 'D'];
const plan: Move[] = ['Wash', 'Hindu', 'Riffle', 'Triple'];
function seeded() {
  let seed = 31;
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

it.each([...shuffles, ...cuts])('%s retains every physical card without mutating the pack', move => {
  for (const size of [32, 52, 53, 156]) {
    const cards = Array.from({ length: size }, (_, id) => ({ id }));
    const mixed = applyMove(Object.freeze(cards), move, seeded());
    expect(mixed).toHaveLength(size);
    expect(new Set(mixed)).toEqual(new Set(cards));
    expect(mixed).not.toEqual(cards);
  }
});

it('requires four to seven moves with a shuffle and a cut', () => {
  expect(validPlan(plan.slice(1))).toBe(false);
  expect(validPlan([...plan, ...plan])).toBe(false);
  expect(validPlan(shuffles.slice(0, 5))).toBe(false);
  expect(validPlan(cuts)).toBe(false);
  expect(validPlan([...plan, 'Wash', 'Wash', 'Straight'])).toBe(true);
  expect(validPlan(automatic(seeded()))).toBe(true);
  expect(() => prepareDeck([], [])).toThrow();
});

it('uses exact alternating Faro order and preserves packet order when cutting', () => {
  const cards = [1, 2, 3, 4, 5, 6];
  expect(applyMove(cards, 'Faro')).toEqual([1, 4, 2, 5, 3, 6]);
  expect(applyMove(cards, 'Straight', () => 0.5)).toEqual([4, 5, 6, 1, 2, 3]);
  expect(applyMove(cards, 'Mongean')).toEqual([6, 4, 2, 1, 3, 5]);
});

it('stacks table first and then seats left from the winner, rejecting duplicate or missing cards', () => {
  const cards = names.map(id => ({ id }));
  const packets = collect(cards.map(c => [c]), 2, names);
  expect(packets.map(p => p.label)).toEqual(['C', 'D', 'A', 'B']);
  expect(() => stack(cards, packets.slice(1))).toThrow();
  expect(() => stack(cards, [...packets.slice(1), packets[1]])).toThrow();
});

it('anchors pickup to seat IDs even when names match and a seat has no cards', () => {
  const packets = collect([[1], [], [2], [3]], 2, ['Table', 'B', 'A', 'A'], [4]);
  expect(packets.map(p => p.seat)).toEqual([undefined, 2, 3, 0]);
  expect(packets.flatMap(p => p.cards)).toEqual([4, 2, 3, 1]);
});

it('collects Marriage groups, Dubli pairs and the reserved Tiplu exactly once', () => {
  const deck = prepareDeck(createMarriageDeck(), plan, seeded());
  const g = createRound(names, deck, 2);
  expect(g.players[2].hand[0]).toBe(deck[0]);
  g.maalCard = g.stock.at(-1);
  g.players[0].dublis = [g.players[0].hand.splice(0, 2)];
  g.players[2].openingGroups = [{ cards: g.players[2].hand.splice(0, 3), kind: 'pure-sequence', isInitialTunnella: false }];
  g.winnerId = 2;
  const packets = marriagePickup(g);
  expect(packets.map(p => p.label)).toEqual(['Table', 'C', 'D', 'A', 'B']);
  expect(stack(deck, packets)).toHaveLength(156);
});

it('carries all thirteen captured tricks into the next Call Break deal', () => {
  const random = seeded();
  const pack = prepareDeck(createFlashDeck(), plan, random);
  let g = createCallBreakRound(names, 0, pack);
  expect(g.players[1].hand).toContain(pack[0]);
  for (let i = 0; i < 56; i++) g = playCallBreak(g, chooseCallBreakAction(observeCallBreak(g), 'easy', random));
  const gathered = stack(pack, callBreakPickup(g));
  const next = prepareDeck(gathered, plan, random);
  expect(createCallBreakRound(names, 1, next).players[2].hand).toContain(next[0]);
});

it('keeps 29’s second half intact until trump and gathers all eight tricks', () => {
  const deck = prepareDeck(deck29(), plan, seeded());
  let g = createRound29(names, 2, [0, 0], deck);
  expect(g.players[3].hand[0]).toBe(deck[0]);
  expect(g.remaining[3][0]).toBe(deck[16]);
  const random = seeded();
  for (let i = 0; i < 100 && !g.result; i++) g = play29(g, choose29(observe29(g), 'Easy', random));
  expect(stack(deck, pickup29(g))).toHaveLength(32);
});

it.each(['jutpatti', 'dhumbal'] as const)('preserves the pop order and indicator for %s', mode => {
  const deck = prepareDeck(pairDeck(), plan, seeded());
  const g = deal(mode, 4, 2, deck);
  expect(g.hands[3][0]).toBe(deck[0]);
  expect(g.stock.at(-1)).toBe(deck[mode === 'jutpatti' ? 22 : 21]);
  g.winner = 1;
  expect(stack(deck, pairsPickup(g, i => names[i]))).toHaveLength(52);
});

it('keeps opening pairs and the single Joker', () => {
  const deck = prepareDeck(createJokerDeck(), plan, seeded());
  const g = createJokerGame(names, deck);
  g.loserId = 1;
  expect(stack(deck, jokerPickup(g))).toHaveLength(53);
});

it('keeps undealt Flash and Kitti cards in their original order', () => {
  const deck = prepareDeck(createFlashDeck(), plan, seeded());
  const flash = createFlashRound(names, 1, undefined, 1, deck);
  expect(flash.players[2].hand[0]).toBe(deck[0]);
  expect(stack(deck, flashPickup(flash.players, 2, deck.slice(12))).slice(0, 40)).toEqual(deck.slice(12));
  const players = dealKitti(4, deck, 2).map((hand, id) => ({
    name: names[id], groups: [hand.splice(0, 3)], hand, draft: [],
  }));
  expect(players[2].groups[0][0]).toBe(deck[0]);
  expect(stack(deck, kittiPickup(players, 1, deck.slice(36)))).toHaveLength(52);
});

it('includes wager cards and resets the used pile on a fresh In Between deal', () => {
  const deck = prepareDeck(createFlashDeck(), plan, seeded());
  let g = start(names, 5, false, deck);
  for (let i = 0; i < 4; i++) {
    g = bet(g, playable(g.posts[i]) ? 5 : 0);
    if (i < 3) g = advance(g);
  }
  expect(g.played?.length).toBeGreaterThan(0);
  const next = stack(deck, betweenPickup(g));
  g = advance(g, next);
  expect(g.played).toEqual([]);
  expect(g.posts[0][0]).toBe(next[0]);
});
