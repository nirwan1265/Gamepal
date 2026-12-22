import { expect, it } from 'vitest';
import { createMarriageDeck } from '../games/marriage/deck';
import { pickupLayout, type PickupCard } from './pickupLayout';

const deck = createMarriageDeck();
const origin = { x: 100, y: 90 };
const back = { x: 24, y: -30, width: 36, height: 52 };
const face = (i: number): PickupCard => ({ ...back, x: i, angle: i - 12, card: deck[i] });

it('collects all exposed Joker pairs from the felt before the last seat, exactly once', () => {
  const exposed = deck.slice(0, 52).map((_, i) => face(i));
  const packets = [2, 3, 0, 1].map(seat => ({
    label: String(seat), seat, ids: exposed.filter((_, i) => i % 4 === seat).map(c => c.card!.id),
  }));
  packets[3].ids.push('joker');
  const scene = pickupLayout(packets, [...exposed, face(3), face(52)], packets.map(() => origin));
  expect(scene).toEqual([
    { label: 'Table', cards: exposed },
    { label: '1', cards: [expect.objectContaining(origin)] },
  ]);
  expect(scene[1].cards[0].card).toBeUndefined();
  expect(packets.flatMap(p => p.ids)).toHaveLength(53);
});

it('preserves a face-up discard, visible groups and the winner-first seat order', () => {
  const packets = [
    { label: 'Table', ids: deck.slice(0, 100).map(c => c.id) },
    { label: 'Winner', seat: 1, ids: [deck[100].id, deck[101].id] },
    { label: 'Next', seat: 0, ids: [deck[102].id] },
  ];
  const stock = { ...back, covers: Infinity };
  const group = { ...face(101), seat: 1 };
  const hand = { ...face(102), seat: 0 };
  const hidden = { ...back, seat: 1 };
  const scene = pickupLayout(packets, [stock, hand, face(52), group, hidden], packets.map(() => origin));
  expect(scene).toEqual([
    { label: 'Table', cards: [stock, face(52)] },
    { label: 'Winner', cards: [hidden, group] },
    { label: 'Next', cards: [hand] },
  ]);
});

it('uses measured trick stacks and closed fans for hidden hands, even with duplicate names', () => {
  const trick = { ...back, seat: 1, covers: 4 };
  const packets = [0, 1].map(seat => ({
    label: 'Player', seat, ids: deck.slice(seat * 8, seat * 8 + 8).map(c => c.id),
  }));
  const scene = pickupLayout(packets, [trick, trick], [origin, back]);
  expect(scene[0].cards).toHaveLength(3);
  expect(scene[0].cards[1]).toMatchObject(origin);
  expect(scene[1].cards).toEqual([trick, trick]);
  expect(scene.flatMap(g => g.cards).every(c => !c.card)).toBe(true);
});
