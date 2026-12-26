import { describe, expect, it } from 'vitest';
import { canWalk, center, ground, rise, run, spinNearby, stepAt, steps, top, tread, wheels } from './hill';

describe('Swayambhunath eastern stairs', () => {
  it('connects both lanes to the courtyard across 365 distinct treads', () => {
    expect(stepAt(0)).toBe(0);
    for (let i = 0; i < 365; i++) {
      const z = -(i + 0.5) * tread;
      expect(stepAt(z)).toBe(i + 1);
      expect(ground(z)).toBeCloseTo((i + 1) * rise);
      expect(canWalk(-1.5, z) && canWalk(1.5, z)).toBe(true);
      expect(canWalk(0, z) || canWalk(5, z)).toBe(false);
    }
    expect(steps).toBe(365);
    expect(ground(-run - 1)).toBe(top);
    expect(canWalk(0, center)).toBe(false);
    expect(canWalk(0, center + 20)).toBe(false);
  });

  it('spins each wheel on approach and permits another pass after moving away', () => {
    const speeds = wheels.map(() => 0);
    const touching = wheels.map(() => false);
    for (const w of wheels) {
      const p = { x: 11.72 * Math.sin(w.angle), z: center + 11.72 * Math.cos(w.angle) };
      expect(canWalk(p.x, p.z)).toBe(true);
      expect(spinNearby(p, speeds, touching)).toBeGreaterThan(0);
      expect(spinNearby(p, speeds, touching)).toBe(0);
    }
    expect(speeds.every((speed) => speed > 0)).toBe(true);
    expect(spinNearby({ x: 0, z: center + 11.72 }, speeds, touching)).toBeGreaterThan(0);
  });
});
