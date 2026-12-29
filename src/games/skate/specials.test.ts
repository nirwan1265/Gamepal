import { describe, expect, it } from 'vitest';
import { buttons, combos, directions } from './controls';
import { advance, press, pressSpecial, release, rider as worldRider, setDirection, shortcut, type Rider } from './engine';
import { height, shift } from './park';

// Plan metres, moved to the park on New Road.
const rider = (x = 22, z = 3) => worldRider(x + shift.x, z + shift.z);
import { skatePose } from './pose';
import { airMoves, darkslide, handstand } from './specials';

function charged(x = 22, z = 3) {
  return Object.assign(rider(x, z), { hot: true, specialMeter: 100 });
}
function highAir() {
  return Object.assign(charged(), { mode: 'air' as const, vert: true, y: 4, vy: 10 });
}
function flick(r: Rider, arrow: string) {
  setDirection(
    r,
    Number(arrow === '→') - Number(arrow === '←'),
    Number(arrow === '↑') - Number(arrow === '↓'),
  );
  setDirection(r, 0, 0);
}

describe('Monkey Jam specials', () => {
  it('leaves the arrows for steering and assigns a unique flip to each direction', () => {
    expect(buttons).toEqual({ KeyW: 'Manual', KeyS: 'Jump', KeyA: 'Flip', KeyD: 'Grab' });
    expect(new Set(directions.map((d) => combos[d][0])).size).toBe(9);
    expect(combos['←'][0]).toBe('Tre Flip');
  });
  it('charges from banked points only, stays hot during drain and can be recharged', () => {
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
    advance(r, 0.31, 0, 0);
    expect(r.specialMeter).toBe(22);
    double();
    advance(r, 0.31, 0, 0);
    double();
    advance(r, 0.31, 0, 0);
    for (let i = 0; i < 2; i++) {
      double();
      advance(r, 0.31, 0, 0);
    }
    expect(r.specialMeter).toBe(100);
    advance(r, 5, 0, 0);
    expect(r.specialMeter).toBeLessThan(100);
    expect(r.hot).toBe(true);
    advance(r, 20, 0, 0);
    expect(r.hot).toBe(false);
    double();
    advance(r, 0.31, 0, 0);
    expect(r.specialMeter).toBe(22);
  });
  for (const move of airMoves) {
    it('animates and lands ' + move.name + ' with two taps and the action key', () => {
      const r = highAir();
      flick(r, move.motion[0]);
      advance(r, 0.14, 0, 0);
      flick(r, move.motion[1]);
      advance(r, 0.1, 0, 0);
      press(r, move.button);
      release(r, move.button);
      expect(r.stunt).toEqual(move);
      advance(r, move.duration / 2, 0, 0);
      const mid = skatePose(r, 0);
      if (move.name === 'McTwist') expect(mid.invert).toBeCloseTo(Math.PI);
      if (move.name === 'Misty Flip') {
        expect(mid.invert).toBeCloseTo(-Math.PI);
        expect(mid.axisTilt).toBeGreaterThan(0.7);
        expect(mid.reach).toBeCloseTo(1);
      }
      if (move.name === 'Ghetto Bird') {
        expect(mid.roll).toBeGreaterThan(Math.PI);
        expect(mid.yaw).toBeCloseTo(r.yaw);
      }
      advance(r, move.duration / 2 + 0.01, 0, 0);
      expect(skatePose(r, 0).yaw - r.yaw).toBeCloseTo(
        Math.PI * (move.name === 'The 900' ? 5 : move.name === 'Ghetto Bird' ? 1 : 3),
      );
      expect(r.score).toBe(0);
      advance(r, 1.5, 0, 0);
      expect(r.score).toBe(move.points);
    });
    it('keeps the normal action at the minimum height for ' + move.name, () => {
      const r = highAir();
      r.y = move.height;
      flick(r, move.motion[0]);
      flick(r, move.motion[1]);
      press(r, move.button);
      expect(r.stunt).toBeNull();
      expect(r.flip ?? r.grab).toBeTruthy();
    });
  }
  it('accepts a curved thumbstick sweep ending past right', () => {
    const r = highAir();
    setDirection(r, 0.18, -0.94);
    setDirection(r, 0.7, -0.7);
    setDirection(r, 0.81, -0.51);
    setDirection(r, 0.84, 0.43);
    press(r, 'Grab');
    expect(r.stunt?.name).toBe('McTwist');
  });
  it('preserves regular diagonal tricks and rejects stale or cold motions', () => {
    const r = highAir();
    setDirection(r, -1, -1);
    press(r, 'Flip');
    expect(r.flip).toBe('Varial Kickflip');
    for (const reason of ['cold', 'expired', 'street']) {
      const v = highAir();
      if (reason === 'cold') v.hot = false;
      if (reason === 'street') v.vert = false;
      flick(v, '→');
      advance(v, 0.2, 0, 0);
      flick(v, '↓');
      if (reason === 'expired') advance(v, 0.46, 0, 0);
      press(v, 'Grab');
      expect(v.stunt).toBeNull();
      expect(v.grab).toBeTruthy();
    }
  });
  it('can land a full 900 from the gate by releasing forward on the first bowl wall', () => {
    const r = charged();
    for (let i = 0; i < 550 && shortcut(r)?.name !== 'The 900'; i++) advance(r, 0.01, 0, r.z > -26 + shift.z ? 1 : 0);
    expect(r.locked).toBe(true);
    advance(r, 0.16, 0, 0);
    pressSpecial(r);
    expect(r.stunt?.name).toBe('The 900');
    advance(r, 1.91, 0, 0);
    expect(r.score).toBeGreaterThan(18000);
    expect(r.hot).toBe(true);
  });
  it('preserves a forward transfer over the lip if push stays down', () => {
    const r = charged(22, -22);
    r.speed = 12;
    advance(r, 0.88, 0, 1);
    expect(r.locked).toBe(false);
    expect(r.z).toBeLessThan(-28);
  });
  it('clears the meter and open combo when an inversion clips the ground', () => {
    const r = highAir();
    r.y = 3.1;
    r.vy = -2;
    r.base = 100;
    pressSpecial(r);
    expect(r.stunt?.name).toBe('McTwist');
    advance(r, 0.65, 0, 0);
    expect(r.mode).toBe('bail');
    expect(r.specialMeter).toBe(0);
    expect(r.hot).toBe(false);
    expect(r.base).toBe(0);
    expect(r.score).toBe(0);
  });
  it('turns the board upside down on rail contact and increases instability', () => {
    function rail(special: boolean) {
      const r = charged(22, -1);
      r.speed = 9;
      press(r, 'Jump');
      release(r, 'Jump');
      advance(r, 0.39, 0, 0);
      if (special) {
        flick(r, '↑');
        flick(r, '↓');
      }
      advance(r, 0.4, 0, 0);
      return r;
    }
    const r = rail(true);
    expect(r.grind).toBe(darkslide.name);
    expect(skatePose(r, 0).roll).toBeCloseTo(Math.PI);
    expect(r.base).toBeGreaterThan(3000);
    expect(Math.abs(r.balance)).toBeGreaterThan(Math.abs(rail(false).balance) * 1.8);
  });
  it('uses a flat ↑ ↓ for handstand, scores only after inversion and banks on W', () => {
    const r = charged();
    r.speed = 5;
    flick(r, '↑');
    advance(r, 0.29, 0, 0);
    flick(r, '↓');
    expect(r.manual).toBe(handstand.name);
    advance(r, 0.2, 0, 0);
    expect(r.base).toBe(0);
    advance(r, 0.15, 0, 0);
    expect(skatePose(r, 0).stand).toBe(1);
    press(r, buttons.KeyW);
    advance(r, 0.4, 0, 0);
    expect(r.score).toBeGreaterThanOrEqual(2500);
    expect(r.y).toBeCloseTo(height(r.x, r.z));
  });
});
