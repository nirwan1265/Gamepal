import { describe, expect, it } from 'vitest';
import { discardSpotAt, discardSpots, seatDiscardSpot } from './discardLayout';

describe('Marriage discard positions', () => {
  const felt = { x: 20, y: 100, width: 270, height: 110 };

  it('keeps the release point as a position relative to the felt', () => {
    expect(discardSpotAt(felt, { x: 128, y: 155 })).toEqual({ x: 0.4, y: 0.5 });
  });

  it('clamps a drop near the felt edge so the card can still fit', () => {
    expect(discardSpotAt(felt, { x: 20, y: 100 })).toEqual({ x: 31 / 270, y: 37 / 110 });
  });

  it('ignores a drop off the felt or before it is measured', () => {
    expect(discardSpotAt(felt, { x: 20, y: 211 })).toBeUndefined();
    expect(discardSpotAt({ ...felt, width: 0 }, { x: 20, y: 100 })).toBeUndefined();
    expect(discardSpotAt(felt, { x: NaN, y: 100 })).toBeUndefined();
  });

  it('reuses nearby landing spots for computer throws', () => {
    const spots = Array.from({ length: 9 }, (_, throwIndex) => seatDiscardSpot(1, throwIndex));
    expect(new Set(spots.map(spot => spot.x)).size).toBe(discardSpots.length);
    expect(spots[0]).toEqual(spots[3]);
  });
});
