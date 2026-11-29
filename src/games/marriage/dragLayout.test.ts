import { expect, it } from 'vitest';
import { edgeScroll, handPlacementAt } from './dragLayout';
import { placeInHand } from '../handLayout';

it('inserts cards rather than swapping them, including cards returned from a group', () => {
  const ids = ['a', 'b', 'c', 'd'];
  expect(placeInHand(ids, 'd', { target: 'a', after: false })).toEqual(['d', 'a', 'b', 'c']);
  expect(placeInHand(ids, 'a', { target: 'c', after: true })).toEqual(['b', 'c', 'a', 'd']);
  expect(placeInHand(ids, 'new', { target: 'b', after: false })).toEqual(['a', 'new', 'b', 'c', 'd']);
  expect(placeInHand(ids, 'a', { target: 'a', after: true })).toEqual(ids);
  expect(placeInHand([], 'new')).toEqual(['new']);
});

it('uses the nearest visible row and inserts at the matching horizontal slot', () => {
  const slots = [
    { id: 'a', bounds: { x: 10, y: 90, w: 50, h: 70 } },
    { id: 'b', bounds: { x: 65, y: 90, w: 50, h: 70 } },
    { id: 'c', bounds: { x: 10, y: 170, w: 50, h: 86 } },
    { id: 'd', bounds: { x: 65, y: 170, w: 50, h: 70 } },
  ];
  const viewport = { x: 0, y: 50, w: 200, h: 240 };
  expect(handPlacementAt(slots, viewport, { x: 64, y: 195 })).toEqual({ target: 'd', after: false });
  expect(handPlacementAt(slots, viewport, { x: 112, y: 122 })).toEqual({ target: 'b', after: true });
  expect(handPlacementAt(slots, { ...viewport, y: 165 }, { x: 20, y: 167 })).toEqual({ target: 'c', after: false });
});

it('scrolls only near an edge of the current drag viewport', () => {
  expect(edgeScroll(102, 100, 200)).toBeLessThan(0);
  expect(edgeScroll(200, 100, 200)).toBe(0);
  expect(edgeScroll(298, 100, 200)).toBeGreaterThan(0);
  expect(edgeScroll(325, 100, 200)).toBe(0);
});
