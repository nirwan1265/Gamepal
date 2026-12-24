import { describe, expect, it } from 'vitest';
import { twoSpeedStick } from '../stick';
import { bindings, press, release, rules, start, step } from './engine';
import { diveDuration, divePose } from './keeping';

function duel() {
  const g = start(67);
  g.phase = 'play';
  g.possession = 1.5;
  const p = g.players[g.owner],
    marker = g.players[8],
    teammate = g.players[5];
  p.yaw = Math.PI / 2;
  Object.assign(marker, { x: p.x + 2.3, z: 0 });
  Object.assign(teammate, { x: 10, z: 0 });
  return { g, p, marker, teammate };
}

describe('Football movement and footwork', () => {
  it('uses two radial bands in every direction with a steady transition', () => {
    expect(twoSpeedStick(3, 0, 40, true)).toEqual({ axis: 0, depth: 0, sprint: false });
    for (const angle of [0, Math.PI / 4, Math.PI / 2, Math.PI, -Math.PI / 4]) {
      const at = (r: number, fast = false) =>
        twoSpeedStick(r * Math.cos(angle), r * Math.sin(angle), 40, fast);
      const jog = at(12);
      expect(jog.sprint).toBe(false);
      expect(Math.hypot(jog.axis, jog.depth)).toBeCloseTo(1);
      expect(at(31).sprint).toBe(false);
      expect(at(36).sprint).toBe(true);
      expect(at(31, true).sprint).toBe(true);
      expect(at(24, true).sprint).toBe(false);
    }
    expect(bindings.ShiftLeft).toBe('sprint');
    expect(bindings.ShiftRight).toBe('sprint');
  });
  it.each([
    ['KeyF', 'stepOver'],
    ['KeyG', 'feint'],
    ['KeyR', 'roll'],
  ])('beats the first marker with %s without bypassing collisions', (key, kind) => {
    const { g, p, marker } = duel();
    press(g, bindings[key], 1);
    expect(g.skill?.kind).toBe(kind);
    expect(g.sprint).toBe(false);
    expect(g.skill?.marker).toBe(marker.id);
    let separation = 0;
    for (let i = 0; i < 90; i++) {
      const before = { ...g.ball };
      step(g, 1);
      expect(Math.hypot(p.x - marker.x, p.z - marker.z)).toBeGreaterThanOrEqual(rules.playerDiameter - 0.001);
      expect(Math.hypot(g.ball.x - before.x, g.ball.z - before.z)).toBeLessThan(0.19);
      separation = Math.max(separation, Math.abs(p.z - marker.z));
    }
    expect(separation).toBeGreaterThan(1.45);
    expect(g.owner).toBe(p.id);
    expect(p.x).toBeGreaterThan(marker.x);
    expect(g.skill).toBeNull();
    press(g, bindings.KeyF, 1);
    expect(g.skill).toBeNull();
    for (let i = 0; i < 60; i++) step(g, 1);
    press(g, bindings.KeyF, 1);
    expect(g.skill?.kind).toBe('stepOver');
  });
  it('allows a second marker to poke the ball loose and cancels the move', () => {
    const { g, marker } = duel();
    const other = g.players[9];
    press(g, 'feint', 1);
    expect(g.skill?.marker).toBe(marker.id);
    Object.assign(other, { x: g.ball.x + 0.18, z: g.ball.z - 0.62 });
    step(g, 1);
    expect(g.owner).toBe(-1);
    expect(g.last).toBe(other.id);
    expect(g.message).toBe('Ball loose!');
    expect(g.skill).toBeNull();
    press(g, 'stepOver');
    expect(g.skill).toBeNull();
  });
  it('plays a low nutmeg through one defender to the runner and returns control', () => {
    const { g, marker, teammate } = duel();
    press(g, bindings.KeyT, 1);
    expect(g.flight?.meg?.marker).toBe(marker.id);
    expect(g.target).toBe(teammate.id);
    for (let i = 0; i < 80 && g.owner < 0; i++) {
      step(g);
      expect(g.ball.y).toBeCloseTo(rules.radius);
    }
    expect(g.message).toBe('Nutmeg!');
    expect(g.selected).toBe(teammate.id);
    expect(g.owner).toBe(teammate.id);
  });
  it('lets a marker close the gap before a nutmeg reaches their boots', () => {
    const { g, marker } = duel();
    press(g, 'nutmeg', 1);
    expect(g.flight?.meg?.marker).toBe(marker.id);
    marker.z = 0.7;
    marker.vz = 0;
    for (let i = 0; i < 50 && g.owner < 0; i++) step(g);
    expect(g.message).toBe('Intercepted');
    expect(g.owner).toBe(marker.id);
  });
  it('ends a move on an early pass and lets you keep steering the receiver', () => {
    const { g } = duel();
    press(g, 'stepOver', 1);
    step(g, 1);
    const q = g.players[5];
    press(g, 'pass', q.x - g.ball.x, q.z - g.ball.z);
    release(g, 'pass');
    expect(g.skill).toBeNull();
    expect(g.selected).toBe(g.target);
    expect(g.flight?.kind).toBe('pass');
  });
  it('allows interceptions on the other side of a nutmeg', () => {
    const { g } = duel();
    const cover = g.players[9];
    Object.assign(cover, { x: 4, z: 0 });
    press(g, 'nutmeg', 1);
    for (let i = 0; i < 50 && g.owner < 0; i++) step(g);
    expect(g.owner).toBe(cover.id);
  });
  it('uses a normal pass without a defender in the lane and never uses skills on a free kick', () => {
    const { g, marker } = duel();
    marker.z = 5;
    g.phase = 'freeKick';
    press(g, 'roll');
    expect(g.skill).toBeNull();
    press(g, 'nutmeg');
    expect(g.flight).toBeNull();
    g.phase = 'play';
    press(g, 'nutmeg', 1);
    expect(g.flight?.kind).toBe('pass');
    expect(g.flight?.meg).toBeUndefined();
    expect(g.skillCooldown).toBe(0);
  });
});

function hit(side: 0 | 1, z: number, rise = 0) {
  const g = start();
  const d = side ? 1 : -1;
  g.phase = 'play';
  g.owner = -1;
  g.last = side ? rules.striker : rules.striker + rules.teamSize;
  g.ball.x = 32 * d;
  g.flight = {
    start: { x: g.ball.x, z: 0 },
    end: { x: d * rules.half, z },
    kind: 'shot',
    shot: 'Normal',
    duration: 0.4,
    age: 0,
    curve: 0,
    lift: 0.4,
    rise,
    fooled: false,
    reaction: 0.14,
  };
  for (let i = 0; i < 70 && g.flight; i++) step(g);
  return { g, k: g.players[side * rules.teamSize] };
}

describe('Keeper gloves and second chances', () => {
  it.each([0, 1] as const)('lets keeper %i hold a straight shot but parry a high one', (side) => {
    const { g, k } = hit(side, 0);
    expect(g.owner).toBe(k.id);
    expect(g.message).toBe('Save!');
    for (let i = 0; i < 30; i++) step(g);
    expect(g.ball.y).toBeGreaterThan(1);
    const high = hit(side, 0, 2);
    expect(high.g.message).toBe('Parried!');
    expect(high.g.ball.vy).toBeGreaterThan(0);
  });
  it.each([0, 1] as const)(
    'pushes wide shots away on both sides of keeper %i with a playable rebound',
    (side) => {
      for (const dir of [-1, 1]) {
        const { g, k } = hit(side, dir * 2.5);
        expect(k.diveSide).toBe(dir);
        expect(k.dive).toBeGreaterThan(0);
        expect(g.owner).toBe(-1);
        expect(g.flight).toBeNull();
        expect(g.last).toBe(k.id);
        expect(g.message).toBe('Parried!');
        expect(g.ball.vx * (side ? -1 : 1)).toBeGreaterThan(0);
        expect(g.ball.vz * dir).toBeGreaterThan(0);
        const before = Math.abs(g.ball.z);
        for (let i = 0; i < 18; i++) step(g);
        expect(g.owner).toBe(-1);
        expect(Math.abs(g.ball.z)).toBeGreaterThan(before + 1);
        for (let i = 0; i < 90; i++) step(g);
        expect(k.dive).toBe(0);
      }
    },
  );
  it('leads with the hands, then lands and recovers', () => {
    expect(divePose(diveDuration).reach).toBe(0);
    expect(divePose(diveDuration - 0.24).reach).toBe(1);
    expect(divePose(diveDuration - 0.47).land).toBe(1);
    expect(divePose(0)).toEqual({ reach: 0, lean: 0, land: 0, crouch: 0 });
  });
});
