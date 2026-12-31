import { describe, expect, it } from 'vitest';
import { buttons, combos, directions, type Direction } from './controls';
import { advance, canLip, press, pressSpecial, release, rider as worldRider, setDirection, specialNow, type Rider } from './engine';
import { height, rails, shift } from './park';
import { skatePose } from './pose';
import { airSpecials, lipSpecial, manualSpecials, railSpecials } from './specials';

// Plan metres, moved to the park on New Road.
const rider = (x = 22, z = 3) => worldRider(x + shift.x, z + shift.z);
const charged = (x = 24, z = 3) => Object.assign(rider(x, z), { hot: true, specialMeter: 100, speed: 4 });
function aim(r: Rider, d: Direction) {
  setDirection(r, Number(d.includes('→')) - Number(d.includes('←')), Number(d.includes('↑')) - Number(d.includes('↓')));
}
function onRail() {
  const rail = rails[2];
  return Object.assign(charged(), { x: rail.x, z: rail.b - 1, y: rail.h, mode: 'rail' as const, rail: 2, grind: '50-50' as const, yaw: Math.PI, speed: 7, elapsed: 1 });
}

describe('the special meter', () => {
  it('leaves the arrows for steering and gives each direction its own flip', () => {
    expect(buttons).toEqual({ KeyW: 'Manual', KeyS: 'Jump', KeyA: 'Flip', KeyD: 'Grab' });
    expect(new Set(directions.map((d) => combos[d][0])).size).toBe(9);
    expect(combos['←'][0]).toBe('Tre Flip');
  });
  it('fills from banked points only, stays lit while it drains and can be filled again', () => {
    const r = rider();
    const double = () => {
      for (let i = 0; i < 2; i++) {
        press(r, 'Flip');
        release(r, 'Flip');
      }
      advance(r, 0.75, 0, 0);
    };
    double();
    expect(r.specialMeter).toBe(0);
    pressSpecial(r);
    expect(r.stunt).toBeNull();
    advance(r, 0.31, 0, 0);
    expect(r.specialMeter).toBeCloseTo((100 * 880) / 3000);
    for (let i = 0; i < 3; i++) {
      double();
      advance(r, 0.31, 0, 0);
    }
    expect(r.specialMeter).toBe(100);
    advance(r, 6, 0, 0);
    expect(r.specialMeter).toBeLessThan(100);
    expect(r.hot).toBe(true);
    advance(r, 20, 0, 0);
    expect(r.hot).toBe(false);
  });
});

describe('one Special button', () => {
  for (const d of directions)
    for (const [taps, move] of airSpecials[d].entries()) {
      it(`does ${move.name} from flat ground at walking pace and lands it`, () => {
        const r = charged();
        r.speed = 0.5;
        aim(r, d);
        expect(specialNow(r)?.name).toBe(airSpecials[d][0].name);
        pressSpecial(r);
        for (let i = 0; i < taps; i++) {
          advance(r, 0.1, 0, 0);
          expect(specialNow(r)?.name).toBe(airSpecials[d][i + 1].name);
          pressSpecial(r);
        }
        expect(r.stunt).toEqual(move);
        // Nothing jumps between one frame and the next.
        let last = skatePose(r, 0);
        while (r.stunt) {
          advance(r, 0.01, 0, 0);
          const now = skatePose(r, 0);
          for (const k of ['yaw', 'invert', 'roll', 'turn', 'end', 'reach', 'shaped', 'axisTilt'] as const)
            if (r.stunt) expect(Math.abs(now[k] - last[k]), k).toBeLessThan(0.75);
          last = now;
          if (r.stunt) expect(r.y).toBeGreaterThan(height(r.x, r.z));
        }
        expect(r.uses[move.name]).toBe(1);
        advance(r, 1, 0, 0);
        expect(r.mode).toBe('roll');
        expect(r.score).toBeGreaterThanOrEqual(move.points);
        expect(r.hot).toBe(true);
      });
    }
  it('works at any height in the air, even just before the ground', () => {
    for (const y of [0.2, 1, 4]) {
      const r = Object.assign(charged(), { mode: 'air' as const, y, vy: -5 });
      pressSpecial(r);
      advance(r, 2, 0, 0);
      expect(r.score).toBeGreaterThanOrEqual(3000);
    }
  });
  it('interrupts a flip or grab instead of refusing', () => {
    for (const button of ['Flip', 'Grab'] as const) {
      const r = charged();
      press(r, 'Jump');
      release(r, 'Jump');
      press(r, button);
      advance(r, 0.1, 0, 0);
      pressSpecial(r);
      expect(r.stunt?.name).toBe('Indy Backflip');
      advance(r, 2, 0, 0);
      expect(r.mode).toBe('roll');
      expect(r.score).toBeGreaterThan(3000);
    }
  });
  it('stops offering the bigger trick once the first is well under way', () => {
    const r = charged();
    pressSpecial(r);
    advance(r, 0.45, 0, 0);
    expect(specialNow(r)).toBeUndefined();
    pressSpecial(r);
    expect(r.stunt?.name).toBe('Indy Backflip');
  });
  it('lands on the bowl wall it left, and goes round again', () => {
    const r = charged(22, -22);
    r.speed = 12;
    for (let i = 0; i < 200 && !r.locked; i++) advance(r, 0.01, 0, 0);
    expect(r.locked).toBe(true);
    aim(r, '→');
    pressSpecial(r);
    advance(r, 0.1, 0, 0);
    pressSpecial(r);
    expect(r.stunt?.name).toBe('The 900');
    advance(r, 2.4, 0, 0);
    expect(r.score).toBeGreaterThan(9000);
    expect(r.mode).not.toBe('bail');
  });
  it('gives every rail direction its own special and changes it on the spot', () => {
    expect(new Set(directions.map((d) => railSpecials[d].name)).size).toBe(9);
    for (const d of directions) {
      const r = onRail();
      aim(r, d);
      pressSpecial(r);
      expect(r.grind).toBe(railSpecials[d].name);
      expect(r.mode).toBe('rail');
      expect(r.base).toBe(railSpecials[d].points);
      pressSpecial(r);
      expect(r.base).toBe(railSpecials[d].points);
    }
    const r = onRail();
    pressSpecial(r);
    advance(r, 0.3, 0, 0);
    expect(skatePose(r, 0).roll).toBeCloseTo(Math.PI);
  });
  it('is harder to hold than a plain grind', () => {
    const [plain, dark] = [onRail(), onRail()];
    pressSpecial(dark);
    for (const r of [plain, dark]) advance(r, 0.45, 0, 0);
    expect(Math.abs(dark.balance)).toBeGreaterThan(Math.abs(plain.balance) * 1.5);
  });
  it('turns a manual into a special manual', () => {
    for (const d of ['', '↑', '↓'] as const) {
      const r = charged();
      press(r, 'Manual');
      advance(r, 0.1, 0, 0);
      aim(r, d);
      pressSpecial(r);
      expect(r.manual).toBe(manualSpecials[d].name);
      advance(r, 0.3, 0, 0);
      press(r, 'Manual');
      advance(r, 0.4, 0, 0);
      expect(r.score).toBeGreaterThanOrEqual(manualSpecials[d].points);
    }
  });
  it('has a special for the edge of a bowl', () => {
    const r = charged(22, -22);
    r.speed = 12;
    for (let i = 0; i < 300 && r.lip === null; i++) {
      if (canLip(r) && !r.wantsLip) press(r, 'Manual');
      advance(r, 0.01, 0, 0);
    }
    expect(r.mode).toBe('lip');
    pressSpecial(r);
    expect(r.lip).toBe(lipSpecial.name);
  });
  it('pays less for the same special each time, down to a quarter', () => {
    const r = charged();
    const paid: number[] = [];
    for (let i = 0; i < 5; i++) {
      const before = r.score;
      pressSpecial(r);
      advance(r, 1.8, 0, 0);
      paid.push(r.score - before);
    }
    expect(paid.map((n) => Math.round((n / paid[0]) * 100))).toEqual([100, 75, 50, 25, 25]);
  });
});
