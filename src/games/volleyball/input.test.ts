import { describe, expect, it } from 'vitest';
import { court, press, start, step } from './engine';
import { stickPosition } from '../stick';
import { bindings } from './input';

describe('Volleyball controls', () => {
  it('ignores small sideways changes and constrains the thumb to the rim', () => {
    expect(stickPosition(4, 20, 40).axis).toBe(0);
    expect(stickPosition(0, 80, 40).axis).toBe(0);
    const diagonal = stickPosition(-60, 80, 40);
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(40);
    expect(diagonal.axis).toBeLessThan(0);
    expect(stickPosition(-150, 0, 40).axis).toBe(-1);
    expect(stickPosition(150, 0, 40).axis).toBe(1);
  });

  it('scales serve aim and running speed with stick travel and stops on release', () => {
    const g = start();
    const half = stickPosition(57, 0, 100).axis;
    expect(half).toBeCloseTo(0.5);
    const full = start();
    for (let i = 0; i < 30; i++) {
      step(g, half);
      step(full, 1);
    }
    expect(g.aim - 6).toBeCloseTo((full.aim - 6) / 2);
    press(g, 'pass');
    for (let i = 0; i < 60; i++) step(g, half);
    expect(g.players[0].vx).toBeCloseTo(court.speed * court.manualPace * 0.34);
    for (let i = 0; i < 24; i++) step(g, 0);
    expect(g.players[0].vx).toBe(0);
  });

  it('maps WASD to the action diamond and arrows to movement', () => {
    expect(bindings).toMatchObject({
      KeyA: 'dive',
      ArrowLeft: 'left',
      KeyD: 'spike',
      ArrowRight: 'right',
      KeyW: 'jump',
      ArrowUp: 'up',
      KeyS: 'pass',
      ArrowDown: 'down',
      KeyJ: 'pass',
      KeyL: 'spike',
    });
  });
});
