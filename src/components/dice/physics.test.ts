import { describe, expect, it } from 'vitest';
import { cupCenter, cupOffset, rattle, readyDie, upright, labels, shake, simulateThrow, type Toss } from './physics';

const start = { x: 185, y: 340, vx: 0, vy: 0, speed: 0 };

function rotation(toss: Toss) {
  // For successive orientations, trace(R₁ᵀR₂) = 1 + 2cos(angle).
  return toss.frames.slice(1).reduce((sum, pose, index) => {
    const trace = pose.axes.reduce((total, axis, i) =>
      total + axis.reduce((dot, v, j) => dot + v * toss.frames[index].axes[i][j], 0), 0);
    return sum + Math.acos((trace - 1)/2);
  }, 0);
}

describe('dice tray', () => {
  it('turns faster shakes into longer tumbles and keeps momentum through a reversal', () => {
    const slow = shake(start, { x: 185, y: 280 }, 240);
    const fast = shake(start, { x: 185, y: 280 }, 24);
    const reversed = shake(fast, { x: 185, y: 290 }, 16);
    expect(reversed.vy).toBeGreaterThan(0);
    expect(reversed.speed).toBeGreaterThan(slow.speed);
    const gentle = simulateThrow(390, 740, slow);
    const hard = simulateThrow(390, 740, fast);
    expect(hard.duration).toBeGreaterThan(gentle.duration);
    expect(rotation(hard)).toBeGreaterThan(rotation(gentle));
    expect(hard).toEqual(simulateThrow(390, 740, fast));
  });

  it('bounces at each wall and stays inside portrait and landscape bounds', () => {
    for (const [width,height] of [[320,660], [844,320]]) {
      for (const [vx,vy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const { frames, size } = simulateThrow(width, height, {
          x: width/2, y: height/2, vx, vy, speed: 2300,
        });
        expect(frames.some((p,i) => i > 0 && (p.x-frames[i-1].x)*vx + (p.y-frames[i-1].y)*vy < 0)).toBe(true);
        expect(frames.every(p => p.x >= size/2 && p.x <= width-size/2 &&
          p.y >= size/2 && p.y <= height-size/2 && p.height >= 0)).toBe(true);
        const bounce = frames.findIndex((p, i) => i > 0 && frames[i-1].height > 0 && p.height === 0);
        expect(bounce).toBeGreaterThan(0);
        expect(frames[bounce+1].height).toBeGreaterThan(0);
      }
    }
  });

  it('rests flat with the requested face on top regardless of the launch', () => {
    for (let i = 0; i < 48; i++) {
      const { frames } = simulateThrow(368, 740, { ...start, vx: Math.sin(i), vy: Math.cos(i), speed: i*50 });
      const final = frames[frames.length-1];
      expect(final.height).toBe(0);
      const index = final.axes.findIndex(axis => Math.abs(axis[2]) > .99999);
      expect(index).toBeGreaterThanOrEqual(0);
      for (let result = 1; result <= 6; result++) {
        const values = labels(final.axes, result);
        expect(new Set([...values, ...values.map(n => 7-n)]).size).toBe(6);
        expect(final.axes[index][2] > 0 ? values[index] : 7-values[index]).toBe(result);
      }
    }
  });

  it('skips flight for reduced motion and clamps offscreen releases', () => {
    const { frames } = simulateThrow(320, 640, { ...start, x: -50, y: 900 }, true);
    expect(frames).toHaveLength(1);
    expect(frames[0].x).toBeGreaterThan(0);
    expect(frames[0].y).toBeLessThan(640);
  });
});

describe('shaker continuity', () => {
  it('jiggles between the walls, turns, and carries momentum through a pause', () => {
    let die = readyDie(3);
    for (let i = 0; i < 60; i++) {
      die = rattle(die, Math.cos(i), 1.5*Math.sin(i*.5), .016);
      expect(Math.abs(die.x)).toBeLessThanOrEqual(.26);
      expect(Math.abs(die.y)).toBeLessThanOrEqual(.54);
    }
    expect(die.axes).not.toEqual(upright);
    expect(rattle(die, 0, 0, .016).axes).not.toEqual(die.axes);
  });

  it('keeps the same orientation, position and pips at release for every outcome', () => {
    for (let face = 1; face <= 6; face++) {
      let die = readyDie(face);
      for (let i = 1; i <= 24; i++) {
        die = rattle(die, Math.sin(i), Math.cos(i), .016);
        const sample = { ...start, vx: i*24, vy: -550, speed: i*95 };
        const center = cupCenter(390, 780, sample);
        for (let result = 1; result <= 6; result++) {
          const { frames, size, values } = simulateThrow(390, 780, sample, false, die, result);
          expect(frames[0].axes).toEqual(die.axes);
          expect(frames[0].x).toBeCloseTo(center.x + die.x * size);
          expect(frames[0].y).toBeCloseTo(center.y + (cupOffset + die.y) * size);
          expect(values).toEqual(die.values);
          const end = frames[frames.length-1].axes;
          const axis = end.findIndex(v => Math.abs(v[2]) > .99999);
          expect(end[axis][2] > 0 ? values[axis] : 7-values[axis]).toBe(result);
        }
      }
    }
  });
});
