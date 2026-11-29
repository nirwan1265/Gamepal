import { expect, it } from 'vitest';
import { sortCardsBySuit } from './cardOrder';

it('orders hearts, clubs, diamonds and spades without changing the original cards', () => {
  const cards = [
    { id: 'joker', rank: 'JOKER', suit: 'joker' },
    { id: 'd', rank: '10', suit: 'diamonds' },
    { id: 'h2', rank: '2', suit: 'hearts' },
    { id: 's', rank: '3', suit: 'spades' },
    { id: 'c', rank: 'K', suit: 'clubs' },
    { id: 'h1', rank: 'A', suit: 'hearts' },
  ];
  expect(sortCardsBySuit(cards).map(card => card.id)).toEqual(['h1', 'h2', 'c', 'd', 's', 'joker']);
  expect(cards[0].id).toBe('joker');
});
