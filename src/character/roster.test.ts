import { expect, it } from 'vitest';
import { seatOrder, shuffled } from './roster';

it('draws unique teams and full card tables without changing the source cast', () => {
  const cast = Array.from({length: 16}, (_, id) => id);
  const first = shuffled(cast, () => 0);
  const second = shuffled(cast, () => 0.75);
  expect(first).not.toEqual(second);
  expect(new Set(first)).toEqual(new Set(cast));
  expect(new Set(first.slice(0, 14)).size).toBe(14);
  expect(cast[0]).toBe(0);
});

it('keeps every seat stable across renders and rematches on the same route', () => {
  const cast = Array.from({ length: 16 }, (_, id) => id);
  const first = seatOrder(cast, 'play/ludo-1');
  expect(new Set(first).size).toBe(16);
  expect(seatOrder(cast, 'play/ludo-2')).not.toEqual(first);
  expect(seatOrder(cast, 'play/ludo-1')).toEqual(first);
});
