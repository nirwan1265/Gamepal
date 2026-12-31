import { describe, expect, it } from 'vitest';
import { combos, directions, type Direction } from './controls';
import { advance, canLip, choices, press, release, rider as worldRider, setDirection, type Rider } from './engine';
import { court, height, shift } from './park';
import { skatePose } from './pose';
import { biggerFlip, flips, freestyle, lateFlips, plants, secondGrab, slides, stalls } from './tricks';

const rider = (x = 24, z = 3) => worldRider(x + shift.x, z + shift.z);
const tap = (r: Rider, b: Parameters<typeof press>[1]) => {
  press(r, b);
  release(r, b);
};
function aim(r: Rider, d: Direction) {
  setDirection(r, Number(d.includes('→')) - Number(d.includes('←')), Number(d.includes('↑')) - Number(d.includes('↓')));
}
const flying = () => Object.assign(rider(), { mode: 'air' as const, y: 3, vy: 5, held: 0.3 });
/** Stopped on the edge of the first bowl. */
function onLip() {
  const r = rider(22, -22);
  r.speed = 12;
  for (let i = 0; i < 400 && r.mode !== 'lip'; i++) {
    if (canLip(r) && !r.wantsLip) tap(r, 'Manual');
    advance(r, 0.01, 0, 0);
  }
  return r;
}
const finite = (r: Rider) => {
  const p = skatePose(r, 0.2);
  for (const v of Object.values(p)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
  expect(p.body?.every(Number.isFinite) ?? true).toBe(true);
};

describe('skateboard tricks', () => {
  it('reaches every flip in the table with Flip, the stick and quick taps', () => {
    const reached = new Set<string>();
    for (const start of [...directions.map((d) => combos[d][0]), ...Object.values(lateFlips)])
      for (let name: keyof typeof flips | undefined = start; name; name = biggerFlip[name]) reached.add(name);
    expect([...Object.keys(flips)].filter((name) => !reached.has(name))).toEqual([]);
    expect(reached.size).toBeGreaterThan(34);
  });
  it('goes up to a triple with three taps, without a jolt', () => {
    for (const d of ['', '↑'] as const) {
      const r = flying();
      r.vy = 7;
      aim(r, d);
      tap(r, 'Flip');
      for (let i = 0; i < 2; i++) {
        advance(r, 0.15, 0, 0);
        const before = skatePose(r, 0);
        tap(r, 'Flip');
        const after = skatePose(r, 0);
        for (const k of ['roll', 'turn', 'end'] as const) expect(after[k]).toBeCloseTo(before[k]);
      }
      const name = d ? 'Triple Impossible' : 'Triple Kickflip';
      expect(r.flip).toBe(name);
      advance(r, 2, 0, 0);
      expect(r.mode).toBe('roll');
      expect(r.score).toBeGreaterThanOrEqual(flips[name][0]);
    }
  });
  it('makes the second flip of a jump a late one', () => {
    for (const d of directions) {
      const r = flying();
      tap(r, 'Flip');
      advance(r, 0.46, 0, 0);
      expect(r.flip).toBeNull();
      r.vy = 6;
      aim(r, d);
      expect(choices(r).tricks[0]).toBe(lateFlips[d]);
      tap(r, 'Flip');
      expect(r.flip).toBe(lateFlips[d]);
      advance(r, 0.15, 0, 0);
      finite(r);
    }
  });
  it('gives a second grab for a tap and a hold', () => {
    for (const d of directions) {
      const r = flying();
      aim(r, d);
      tap(r, 'Grab');
      advance(r, 0.06, 0, 0);
      press(r, 'Grab');
      const [, first] = combos[d];
      expect(r.grab).toBe(secondGrab[first]);
      advance(r, 0.3, 0, 0);
      expect(skatePose(r, 0).reach).toBeGreaterThan(0.9);
      finite(r);
      release(r, 'Grab');
      expect(r.uses[secondGrab[first]]).toBe(1);
    }
  });
  it('slides on a rail with the Grab button', () => {
    for (const d of directions) {
      const r = Object.assign(rider(40, 1), { mode: 'rail' as const, rail: 2, grind: '5-0' as const, speed: 7, elapsed: 1, yaw: Math.PI });
      aim(r, d);
      expect(choices(r).pad).toEqual(['Grind', 'Flip', 'Slide', 'Jump']);
      tap(r, 'Grab');
      expect(r.grind).toBe(slides[d]);
      finite(r);
    }
  });
  it('stands on the board in a manual, and rolls on', () => {
    for (const d of directions) {
      const r = rider();
      r.speed = 6;
      tap(r, 'Manual');
      advance(r, 0.2, 0, 0);
      aim(r, d);
      tap(r, 'Grab');
      expect(r.manual).toBe(freestyle[d]);
      advance(r, 0.3, 0, 0);
      finite(r);
      expect(r.mode).toBe('manual');
      tap(r, 'Manual');
      advance(r, 0.4, 0, 0);
      expect(r.score).toBeGreaterThan(500);
    }
  });
  it('names the ways of jumping', () => {
    for (const [d, name] of [['', 'Ollie'], ['↓', 'Boneless'], ['↓←', 'No Comply'], ['↓→', 'Fastplant']] as const) {
      const r = rider();
      aim(r, d);
      tap(r, 'Jump');
      expect(r.uses[name]).toBe(1);
      advance(r, 0.1, 0, 0);
      finite(r);
    }
    const r = rider();
    r.speed = 5;
    aim(r, '↑');
    advance(r, 0.05, 0, 0);
    aim(r, '↓');
    expect(r.manual).toBe('Nose Manual');
    tap(r, 'Jump');
    expect(r.uses.Nollie).toBe(1);
  });
});

describe('the edge of a bowl', () => {
  it('stops there, changes stalls and plants, then drops back in', () => {
    const start = onLip();
    expect(start.mode).toBe('lip');
    expect(start.lip).toBe(stalls['']);
    for (const [button, table] of [['Manual', stalls], ['Grab', plants]] as const)
      for (const d of directions) {
        const r = onLip();
        advance(r, 0.2, 0, 0);
        aim(r, d);
        tap(r, button);
        expect(r.lip).toBe(table[d]);
        advance(r, 0.15, 0, 0);
        finite(r);
        const spot = r.z;
        tap(r, 'Jump');
        advance(r, 0.8, 0, 0);
        expect(r.mode).toBe('roll');
        // Back into the bowl, not over the edge.
        expect(r.z).toBeGreaterThan(spot);
        expect(height(r.x, r.z)).toBeLessThan(0);
      }
  });
  it('is reached at any speed, even with forward held, from every bowl and the ramp', () => {
    for (const [x, z] of [[22, -22], [37, -21], [48, 16], [53, -20], [26, 18]])
      for (const speed of [5, 8, 12]) {
        const r = rider(x, z);
        r.speed = speed;
        for (let i = 0; i < 400 && r.mode !== 'lip'; i++) {
          if (canLip(r) && !r.wantsLip) tap(r, 'Manual');
          advance(r, 0.01, 0, 1);
        }
        expect(r.mode, [x, z, speed].join()).toBe('lip');
      }
  });
  it('is lost if the balance goes', () => {
    const r = onLip();
    for (let i = 0; i < 150 && r.mode === 'lip'; i++) advance(r, 0.01, 1, 0);
    expect(r.mode).toBe('bail');
    advance(r, 1, 0, 0);
    expect(r.mode).toBe('roll');
    expect(r.score).toBe(0);
  });
  it('does not take over the button on flat ground', () => {
    const r = rider();
    r.speed = 5;
    expect(canLip(r)).toBe(false);
    expect(choices(r).pad[0]).toBe('Manual');
  });
});

describe('the painted wall', () => {
  const atWall = (angle: number) =>
    Object.assign(rider(30, -41.4), { mode: 'air' as const, y: 1.2, vy: 1, speed: 9, held: 0.3, yaw: Math.PI + angle });
  it('is ridden along when met at an angle, either way, and left with a wallie', () => {
    for (const side of [-1, 1]) {
      const r = atWall(side * 1.1);
      advance(r, 0.3, 0, 0);
      expect(r.mode).toBe('wall');
      expect(r.uses.Wallride).toBe(1);
      expect(choices(r).pad[3]).toBe('Wallie');
      const x = r.x;
      advance(r, 0.2, 0, 0);
      expect(Math.sign(r.x - x)).toBe(-side);
      finite(r);
      tap(r, 'Jump');
      expect(r.mode).toBe('air');
      expect(r.uses.Wallie).toBe(1);
      advance(r, 0.3, 0, 0);
      expect(r.z).toBeGreaterThan(court.back + 1);
    }
  });
  it('still bounces straight hits, higher with a planted foot', () => {
    const [plain, plant] = [atWall(0), atWall(0)];
    advance(plain, 0.05, 0, 0);
    aim(plant, '↓');
    advance(plant, 0.05, 0, -1);
    expect(plain.uses['Wall bounce']).toBe(1);
    expect(plant.uses['Wall Plant']).toBe(1);
    expect(plant.vy).toBeGreaterThan(plain.vy);
  });
  it('lets go by itself', () => {
    const r = atWall(1.1);
    advance(r, 3, 0, 0);
    expect(r.mode).toBe('roll');
  });
});
