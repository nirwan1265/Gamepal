import { describe, expect, it } from 'vitest';
import { cardAdvance, fanDropIndex, placeInHand } from './handLayout';

describe('fanned hand rearrangement', () => {
  it('uses the exposed card spacing to move one card without shifting the other cards out of order', () => {
    const ids = Array.from({ length: 13 }, (_, index) => String(index + 1));
    const advance = cardAdvance(440, 44, ids.length, -4);
    expect(advance).toBe(33);
    const from = 1;
    const to = fanDropIndex(from, advance * 4.15, advance, ids.length);
    expect(to).toBe(5);
    expect(placeInHand(ids, ids[from], { target: ids[to], after: true }))
      .toEqual(['1', '3', '4', '5', '6', '2', '7', '8', '9', '10', '11', '12', '13']);
  });

  it('clamps a drag to the first and last positions and keeps the source if there is no spacing', () => {
    expect(fanDropIndex(5, -400, 22, 13)).toBe(0);
    expect(fanDropIndex(5, 400, 22, 13)).toBe(12);
    expect(fanDropIndex(5, 400, 0, 13)).toBe(5);
  });
});
