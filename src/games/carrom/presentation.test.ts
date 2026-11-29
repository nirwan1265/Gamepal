import { expect, it } from 'vitest';
import { drawnBackStriker, DROP_MS, pocketFall, RELEASE_MS } from './presentation';

it('moves the pulled striker back to its legal launch point before physics starts', () => {
  expect(drawnBackStriker(500, 850, -Math.PI / 2, 1)).toEqual({ x: 500, y: 894 });
  expect(drawnBackStriker(500, 850, -Math.PI / 2, 1, RELEASE_MS / 2).y).toBe(861);
  expect(drawnBackStriker(500, 850, -Math.PI / 2, 1, RELEASE_MS)).toEqual({ x: 500, y: 850 });
});

it('shrinks and fades a captured piece toward the correct pocket', () => {
  const disc = { id: 'white', kind: 'white' as const, x: 940, y: 55, vx: 0, vy: 0, pocketed: true };
  expect(pocketFall(disc, 0)).toEqual({ x: 940, y: 55, scale: 1, opacity: 1 });
  const middle = pocketFall(disc, DROP_MS / 2);
  expect(middle.x).toBeGreaterThan(940);
  expect(middle.y).toBeLessThan(55);
  expect(middle.scale).toBeLessThan(1);
  expect(middle.opacity).toBeLessThan(1);
  expect(pocketFall(disc, DROP_MS)).toMatchObject({ x: 960, y: 40, opacity: 0 });
});
