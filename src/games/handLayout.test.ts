import { describe, expect, it } from 'vitest';
import { cardAdvance, cardGridDropIndex, cardGridLayout, fanDropIndex, placeInHand } from './handLayout';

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

describe('full card touch targets', () => {
  const card = { width: 44, height: 48 };
  const count = 13;

  it.each([380, 470, 620])('fits 13 distinct targets in a %ipx rail', width => {
    const { height, slots } = cardGridLayout(width, count, card, 4);
    expect(height).toBe(width >= 620 ? 48 : 100);
    expect(slots).toHaveLength(13);
    slots.forEach((slot, index) => {
      expect(slot.x).toBeGreaterThanOrEqual(0);
      expect(slot.x + card.width).toBeLessThanOrEqual(width);
      expect(slots.slice(index + 1).every(other => Math.abs(slot.x - other.x) >= card.width ||
        Math.abs(slot.y - other.y) >= card.height)).toBe(true);
    });
  });

  it('identifies a drop across rows without moving a card dropped on its own spot', () => {
    const { slots } = cardGridLayout(470, count, card, 4);
    const origin = slots[2], destination = slots[9];
    expect(cardGridDropIndex(slots, 2, 0, 0)).toBe(2);
    expect(cardGridDropIndex(slots, 2, destination.x - origin.x, destination.y - origin.y)).toBe(9);
  });
});
