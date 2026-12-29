import { describe, expect, it } from 'vitest';
import { buddha } from './buddha';
import { canopies, niche, pedestals, poleSpan } from './stairway';

const { vertices, indices } = buddha();
const range = (k: number) => {
  let low = Infinity,
    high = -Infinity;
  for (let i = k; i < vertices.length; i += 11) {
    low = Math.min(low, vertices[i]);
    high = Math.max(high, vertices[i]);
  }
  return [low, high];
};

describe('Swayambhu Buddha', () => {
  it('unpacks the Blender model into the city vertex layout', () => {
    expect(vertices.length % 11).toBe(0);
    expect(indices.length % 3).toBe(0);
    expect(vertices.every(Number.isFinite)).toBe(true);
    expect(indices.reduce((a, b) => Math.max(a, b), 0)).toBe(vertices.length / 11 - 1);
    expect(range(1)[0]).toBeCloseTo(0, 3);
    expect(range(1)[1]).toBeGreaterThan(4);
    for (const k of [6, 7, 8]) {
      expect(range(k)[0]).toBeGreaterThanOrEqual(0);
      expect(range(k)[1]).toBeLessThanOrEqual(1);
    }
    for (let i = 0; i < vertices.length; i += 11)
      expect(Math.abs(Math.hypot(vertices[i + 3], vertices[i + 4], vertices[i + 5]) - 1)).toBeLessThan(0.03);
  });

  it('fits its plinths, clear of the prayer flag poles', () => {
    const buddhas = pedestals.filter((p) => p.kind === 'buddha');
    expect(buddhas).toHaveLength(2);
    const f = canopies.find((c) => c.index === 2)!;
    for (const p of buddhas) {
      const yaw = -p.side * 0.21;
      for (const x of range(0))
        for (const z of range(2)) {
          expect(Math.abs(p.scale * (x * Math.cos(yaw) + z * Math.sin(yaw)))).toBeLessThan(p.width / 2 + 0.07);
          expect(Math.abs(p.scale * (z * Math.cos(yaw) - x * Math.sin(yaw)))).toBeLessThan(p.depth / 2 + 0.12);
        }
      expect(poleSpan(f)).toBeGreaterThan(Math.abs(p.x - f.x) + p.width / 2 + 0.15);
    }
  });

  it('fits the upper niche', () => {
    expect((range(0)[1] - range(0)[0]) * 0.6).toBeLessThan(3.13);
    expect(-0.72 + 0.6 * -range(2)[0]).toBeLessThan(0);
    expect(0.72 + 0.6 * range(2)[1]).toBeLessThan(niche.end - niche.start);
  });
});
