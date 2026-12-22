import { expect, it } from 'vitest';
import { cuts, shuffles } from '../games/deckPrep';
import { moves, smooth, tracks } from './deckMotion';

it.each([...cuts, ...shuffles])('%s plays continuously between squared packs', move => {
  const paths = tracks(move);
  expect(moves[move][0]).toBeGreaterThan(1000);
  const heights = (end: boolean) => paths.map(path => path[end ? path.length - 1 : 0][2]).sort();
  expect(heights(false)).toEqual(heights(true));
  for (const path of paths) {
    const points = smooth(path);
    expect(points.every((point, j) => point.every(Number.isFinite) && point[0] <= 1 &&
      (!j || point[0] > points[j - 1][0]))).toBe(true);
    for (const [, x, , angle, scale] of [points[0], points[points.length - 1]]) {
      expect([x, angle % 180, scale]).toEqual([0, 0, 1]);
    }
  }
});
