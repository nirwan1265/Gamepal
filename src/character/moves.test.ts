import { describe, expect, it } from 'vitest';
import { emotes, fallenPose, gait, jumpPose, mix, runPose, slidePose, type Steps } from './moves';

describe('body moves', () => {
  it('packs every pose as twenty finite numbers for the shader', () => {
    const all = [slidePose(1), jumpPose(0), jumpPose(1), fallenPose];
    for (let i = 0; i < 40; i++) all.push(runPose(i * 0.37));
    for (const f of Object.values(emotes)) for (const t of [0, 0.4, 2]) if (f(t).pose) all.push(f(t).pose!);
    for (const p of all) {
      expect(p).toHaveLength(20);
      expect(p.every(Number.isFinite)).toBe(true);
    }
    expect(mix(jumpPose(0), fallenPose, 1)).toEqual(fallenPose.map((v) => expect.closeTo(v, 9)));
  });
  it('runs smoothly, with each side half a cycle behind the other', () => {
    const turn = Math.PI * 2;
    for (let a = 0; a < turn; a += 0.05) {
      const p = runPose(a),
        half = runPose(a + Math.PI),
        next = runPose(a + 0.05);
      for (const k of [0, 2, 4, 6]) expect(p[k]).toBeCloseTo(half[k + 1], 9);
      for (let k = 0; k < 20; k++) expect(Math.abs(next[k] - p[k]), `${a} ${k}`).toBeLessThan(0.2);
      runPose(a + turn).forEach((v, k) => expect(v).toBeCloseTo(p[k], 9));
    }
  });
  it('changes from walking to running with speed, on every frame rate', () => {
    for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
      const p: Steps = { stride: 0 };
      for (let t = 0; t < 1; t += dt) gait(p, 4.1 * dt, dt);
      expect(p.run).toBe(0);
      for (let t = 0; t < 1; t += dt) gait(p, 6.6 * dt, dt);
      expect(p.run).toBe(1);
      for (let t = 0; t < 1; t += dt) gait(p, 0, dt);
      expect(p.run).toBe(0);
      expect(p.stride).toBe(0);
    }
  });
});
