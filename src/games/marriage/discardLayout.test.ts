import { describe, expect, it } from 'vitest';
import { clearStockArea, discardPosition, discardSpotAt, marriageSeatCorner, tossToward } from './discardLayout';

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

  it('varies landings inside the recipient area and keeps the throw with that player after a handoff', () => {
    const left = tossToward(1, () => 0.5);
    expect(discardPosition(left, 0, 5, true)).toEqual({ x: 0.22, y: 0.64 });
    expect(discardPosition(left, 1, 5, true)).toEqual({ x: 0.5, y: 0.76 });
    const towardViewer = tossToward(0, () => 0.6);
    const landing = discardPosition(towardViewer, 0, 5, true);
    expect(landing.x).toBeGreaterThan(0.5);
    expect(landing.y).toBeGreaterThan(0.76);
    expect(discardPosition(tossToward(1, () => 0.8), 0, 5, true)).not.toEqual(discardPosition(left, 0, 5, true));
  });

  it('keeps automatic tosses clear of the deck on a shallow felt', () => {
    const towardMiddle = { x: 0.49, y: 0.31 };
    expect(clearStockArea(towardMiddle, 550, 140).x).toBeGreaterThan(0.61);
    expect(clearStockArea(towardMiddle, 550, 350)).toEqual(towardMiddle);
  });

  it('keeps the dealer lane clear and follows the corner seats when the viewer changes', () => {
    expect([2, 3, 4, 0, 1].map(seat => marriageSeatCorner(seat, 2, 5)))
      .toEqual([undefined, 'lowerLeft', 'upperLeft', 'upperRight', 'lowerRight']);
    const towardFirstSeat = tossToward(0, () => 0.5);
    expect(discardPosition(towardFirstSeat, 2, 5, true)).toEqual({ x: 0.68, y: 0.29 });
    expect(discardPosition(towardFirstSeat, 3, 5, true)).toEqual({ x: 0.32, y: 0.29 });
  });
});
