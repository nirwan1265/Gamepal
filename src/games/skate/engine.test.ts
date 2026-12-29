import { describe, expect, it } from 'vitest';
import {
  press,
  release,
  advance,
  pending,
  rider as worldRider,
  rules,
  tricks,
  setDirection,
  canRevert,
  resetInput,
  type Rider,
} from './engine';
import { combos, directions, type Direction, type Button } from './controls';
import { skatePose } from './pose';
import { pools, rails, height, inside, skateStop, court, shift } from './park';
import { streetRoute } from '../../kathmandu/avenue';
import { heritageStops } from '../../kathmandu/oldTown';
import { canWalk, ground } from '../../kathmandu/hill';

const tap = (r: Rider, b: Button) => {
  press(r, b);
  release(r, b);
};
function axes(d: Direction) {
  return [
    Number(d.includes('→')) - Number(d.includes('←')),
    Number(d.includes('↑')) - Number(d.includes('↓')),
  ] as const;
}
// Positions below are in the park's plan metres; `rider` and `at` move them to New Road.
const rider = (x = 22, z = 3, contest = false) => worldRider(x + shift.x, z + shift.z, contest);
describe('New Skate Park', () => {
  it('opens onto New Road through the gate, keeping the fence solid', () => {
    const newRoad = heritageStops.find((s) => s.name === 'New Road')!;
    expect(streetRoute(newRoad, skateStop, canWalk).at(-1)).toEqual(skateStop);
    for (let x = court.left - 4; x < court.left + 6; x += 0.1) expect(canWalk(x, skateStop.z)).toBe(true);
    expect(canWalk(court.left, skateStop.z - 4)).toBe(false);
    expect(canWalk(court.left, skateStop.z + 6)).toBe(false);
    expect(canWalk(court.left + 11, court.front)).toBe(false);
    for (const { x, z } of pools) {
      expect(ground(z, x)).toBeLessThan(-2);
      const path = streetRoute({ x, z }, newRoad, canWalk);
      expect(path.at(-1)).toEqual(newRoad);
    }
  });
  it('rides over the old road and onto the new mini ramp in one run', () => {
    const r = rider(26, 4);
    r.yaw = 0;
    r.speed = 11;
    let high = 0;
    for (let i = 0; i < 65; i++) {
      advance(r, 1 / 60, 0, 1);
      high = Math.max(high, r.y);
    }
    expect(r.z).toBeGreaterThan(13 + shift.z);
    expect(high).toBeGreaterThan(2);
  });
  it('reflects off the new back wall and rewards an airborne bounce', () => {
    const r = rider(28, -41.52);
    Object.assign(r, { yaw: Math.PI, speed: 9, mode: 'air', vy: 0, y: 1 });
    advance(r, 0.05, 0, 0);
    expect(Math.cos(r.yaw)).toBeGreaterThan(0.9);
    expect(r.vy).toBeGreaterThan(0);
    expect(r.uses['Wall bounce']).toBe(1);
  });
  it('accelerates downhill and respects the speed cap and fence', () => {
    const r = rider(22, -16.8);
    advance(r, 0.6, 0, 0);
    expect(r.speed).toBeGreaterThan(1);
    for (let i = 0; i < 600; i++) {
      advance(r, 0.05, Math.sin(i * 0.047), 1);
      expect(inside(r.x, r.z)).toBe(true);
      expect(r.y).toBeGreaterThanOrEqual(height(r.x, r.z) - 1e-6);
      expect(r.speed).toBeLessThanOrEqual(rules.maxSpeed);
    }
  });
  for (const d of directions) {
    it('chooses and banks the flip for ' + (d || 'neutral'), () => {
      const r = rider();
      press(r, 'Jump');
      advance(r, 0.7, 0, 0);
      release(r, 'Jump');
      setDirection(r, ...axes(d));
      tap(r, 'Flip');
      const trick = combos[d][0];
      expect(r.flip).toBe(trick);
      advance(r, 0.38, 0, 0);
      expect(r.y).toBeGreaterThan(1);
      advance(r, 1, 0, 0);
      expect(r.mode).toBe('roll');
      expect(r.score).toBe((tricks[trick][0] + 60) * 2);
    });
    it('holds and releases ' + combos[d][1] + ' once', () => {
      const r = rider();
      press(r, 'Grab');
      expect(r.grab).toBeNull();
      tap(r, 'Jump');
      setDirection(r, ...axes(d));
      press(r, 'Grab');
      advance(r, 0.23, 0, 0);
      expect(r.grab).toBe(combos[d][1]);
      expect(skatePose(r, 0).reach).toBe(1);
      release(r, 'Grab');
      expect(r.grab).toBeNull();
      expect(r.uses[combos[d][1]]).toBe(1);
    });
    it('auto-grinds ' + combos[d][2] + ' with a balance grace period', () => {
      const r = worldRider(rails[0].x, shift.z - 1);
      r.speed = 9;
      tap(r, 'Jump');
      advance(r, 0.39, 0, 0);
      expect(r.mode).toBe('air');
      advance(r, 0.16, ...axes(d));
      expect(r.mode).toBe('rail');
      expect(r.grind).toBe(combos[d][2]);
      expect(r.balance).toBe(0);
      expect(r.x).toBe(rails[0].x);
    });
  }
  it('buffers a released diagonal for 120ms only', () => {
    for (const t of [0.11, 0.13]) {
      const r = rider();
      setDirection(r, -1, 1);
      setDirection(r, -1, 0);
      advance(r, t, 0, 0);
      tap(r, 'Flip');
      expect(r.flip).toBe(t < 0.12 ? 'Hardflip' : 'Kickflip');
    }
  });
  it('flicks in opposite directions, lifts clear and catches before touchdown', () => {
    for (const facing of [0, 1]) {
      const r = rider();
      setDirection(r, facing, 0);
      tap(r, 'Flip');
      expect(skatePose(r, 0).liftFeet).toBe(0);
      advance(r, 0.105, 0, 0);
      const kick = skatePose(r, 0);
      expect(kick.flick).toBeCloseTo(facing ? -1 : 1);
      expect(kick.liftFeet).toBeCloseTo(1);
      advance(r, 0.22, 0, 0);
      expect(skatePose(r, 0).flick).toBeCloseTo(0);
      expect(skatePose(r, 0).liftFeet).toBe(1);
      advance(r, 0.13, 0, 0);
      expect(r.mode).toBe('air');
      expect(skatePose(r, 0)).toMatchObject({ flick: 0, liftFeet: 0, roll: 0 });
    }
  });
  it('keeps each grab on the deck and blends out without awarding extra hold time', () => {
    for (const d of directions) {
      const r = rider();
      tap(r, 'Jump');
      setDirection(r, ...axes(d));
      press(r, 'Grab');
      advance(r, 0.21, 0, 0);
      const pose = skatePose(r, 0);
      expect(pose.bank).toBe(pose.roll);
      expect(pose.liftFeet).toBe(0);
      if (r.grab !== 'Christ Air') {
        expect(Math.abs(pose.hand)).toBe(1);
        expect(Math.abs(pose.gripX) === 0.17 || Math.abs(pose.gripZ) > 0.55).toBe(true);
      }
      release(r, 'Grab');
      const score = pending(r);
      expect(skatePose(r, 0).reach).toBeCloseTo(1);
      advance(r, 0.075, 0, 0);
      expect(skatePose(r, 0).reach).toBeCloseTo(0.5);
      advance(r, 0.08, 0, 0);
      expect(skatePose(r, 0).reach).toBe(0);
      expect(pending(r)).toBe(score);
    }
  });
  it('upgrades a double tap without resetting the deck and lands both rotations', () => {
    for (const d of ['', '→', '↓←'] as const) {
      const r = rider();
      setDirection(r, ...axes(d));
      tap(r, 'Flip');
      advance(r, 0.17, 0, 0);
      const before = skatePose(r, 0);
      tap(r, 'Flip');
      expect(skatePose(r, 0).roll).toBeCloseTo(before.roll);
      expect(skatePose(r, 0).flick).toBeCloseTo(before.flick);
      expect(skatePose(r, 0).liftFeet).toBeCloseTo(before.liftFeet);
      expect(skatePose(r, 0).turn).toBeCloseTo(before.turn);
      expect(r.flip).toBe(d === '→' ? 'Double Heelflip' : d === '↓←' ? 'Tre Flip' : 'Double Kickflip');
      advance(r, 0.91, 0, 0);
      expect(r.score).toBeGreaterThan(800);
    }
  });
  it('also upgrades a held varial to a Tre Flip', () => {
    const r = rider();
    setDirection(r, -1, -1);
    press(r, 'Flip');
    advance(r, 0.24, 0, 0);
    expect(r.flip).toBe('Tre Flip');
  });
  it('uses a held side for a half turn and ignores short modifier taps', () => {
    for (const t of [0.1, 0.24]) {
      const r = rider();
      tap(r, 'Jump');
      advance(r, t, -1, 0);
      advance(r, 0.5, 0, 0);
      expect(r.uses['180°']).toBe(t > 0.15 ? 1 : undefined);
    }
  });
  it('chains different tricks and discounts repeats until the landing is banked', () => {
    const r = rider();
    tap(r, 'Flip');
    advance(r, 0.7, 0, 0);
    setDirection(r, 1, 0);
    tap(r, 'Flip');
    advance(r, 0.7, 0, 0);
    expect(pending(r)).toBe((60 + 150 + 45 + 150) * 3);
    expect(r.score).toBe(0);
    advance(r, 0.35, 0, 0);
    expect(r.score).toBe(1215);
  });
  it('never awards a grind from riding straight into the post', () => {
    const r = rider();
    advance(r, 1.94, 0, 1);
    expect(r.mode).toBe('roll');
    expect(r.grind).toBeNull();
  });
  it('ignores late flips under 60 cm but bails on an unfinished trick begun higher', () => {
    for (const t of [0.42, 0.58]) {
      const r = rider();
      tap(r, 'Jump');
      advance(r, t, 0, 0);
      tap(r, 'Flip');
      expect(!!r.flip).toBe(t < 0.5);
      advance(r, 0.31, 0, 0);
      expect(r.mode).toBe(t < 0.5 ? 'bail' : 'roll');
      advance(r, 1, 0, 0);
      expect(r.score).toBe(t < 0.5 ? 0 : 60);
    }
  });
  it('switches on a rail then flips out', () => {
    const r = rider(22, -1);
    r.speed = 9;
    tap(r, 'Jump');
    advance(r, 0.72, 0, 0);
    setDirection(r, -1, 0);
    tap(r, 'Grab');
    expect(r.grind).toBe('Boardslide');
    tap(r, 'Flip');
    expect(r.grind).toBeNull();
    expect(r.flip).toBe('Tre Flip');
  });
  it('recognises both manual sequences just before or after landing', () => {
    for (const sign of [1, -1])
      for (const t of [0.5, 0.7]) {
        const r = rider();
        r.speed = 6;
        tap(r, 'Jump');
        advance(r, t, 0, 0);
        setDirection(r, 0, -sign);
        advance(r, 0.07, 0, sign);
        advance(r, 0.14, 0, 0);
        expect(r.manual).toBe(sign > 0 ? 'Manual' : 'Nose Manual');
        tap(r, 'Manual');
        expect(r.mode).toBe('roll');
      }
  });
  it('expires old manual requests and cancels holds on pause', () => {
    const r = rider();
    r.speed = 4;
    tap(r, 'Jump');
    setDirection(r, 0, 1);
    advance(r, 0.3, 0, 0);
    setDirection(r, 0, -1);
    advance(r, 0.43, 0, 0);
    expect(r.manual).toBeNull();
    press(r, 'Jump');
    resetInput(r);
    release(r, 'Jump');
    expect(r.mode).toBe('roll');
  });
  it('only reverts within 200ms of a vert landing and extends the combo', () => {
    for (const t of [0.12, 0.22]) {
      const r = rider(22, -22);
      r.speed = 12;
      advance(r, 0.82, 0, 0);
      for (let i = 0; i < 220 && r.locked; i++) advance(r, 0.01, 0, 0);
      advance(r, t, 0, 0);
      expect(canRevert(r)).toBe(t < 0.2);
      tap(r, 'Manual');
      if (t < 0.2) {
        advance(r, 0.21, 0, 0);
        expect(r.uses.Revert).toBe(1);
        expect(r.score).toBe(0);
      } else expect(r.uses.Revert).toBeUndefined();
    }
  });
  it('snaps on descent and allows an exit pop just past the end of the rail', () => {
    const r = worldRider(rails[0].x, shift.z - 1);
    r.speed = 9;
    tap(r, 'Jump');
    advance(r, 0.24, 0, 0);
    expect(r.mode).toBe('air');
    advance(r, 0.4, 0, 0);
    expect(r.mode).toBe('rail');
    advance(r, 0.42, 0, 0);
    expect(r.grace).toBeGreaterThan(0);
    tap(r, 'Jump');
    expect(r.vy).toBeGreaterThan(5);
    expect(r.uses.Ollie).toBe(2);
  });
  it('links a manual and loses it if balance goes too far', () => {
    const r = rider();
    r.speed = 4;
    tap(r, 'Manual');
    advance(r, 0.1, 0, 0);
    expect(r.mode).toBe('manual');
    advance(r, 0.5, 0, 1);
    expect(r.mode).toBe('bail');
    expect(r.score).toBe(0);
  });
  it('returns to the bowl when the stick is released on a vert air', () => {
    const r = rider(22, -22);
    r.speed = 12;
    advance(r, 0.82, 0, 0);
    expect(r.locked).toBe(true);
    const spot = r.z;
    advance(r, 0.3, 0, 0);
    expect(r.z).toBe(spot);
    advance(r, 0.91, 0, 0);
    expect(r.z).toBeGreaterThan(spot);
  });
  it('stops the Jam exactly at the buzzer without awarding an airborne combo', () => {
    const r = rider(22, 3, true);
    tap(r, 'Flip');
    advance(r, 59.9, 0, 0);
    const score = r.score;
    expect(score).toBeGreaterThan(0);
    tap(r, 'Flip');
    advance(r, 1, 0, 0);
    expect(r.remaining).toBe(0);
    tap(r, 'Jump');
    advance(r, 5, 0, 1);
    expect(r.score).toBe(score);
    expect(r.elapsed).toBeCloseTo(60);
  });
});
