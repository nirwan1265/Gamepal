import { describe, expect, it } from 'vitest';
import { canRide } from './avenue';
import { canWalk, ground } from './hill';
import { squareX, squareZ } from './oldTown';
import { crossings, street } from './newRoadPath';

const at = (x: number, z: number) => [squareX + x, squareZ + z] as const;
describe('New Road', () => {
  it('lets bicycles and motorbikes ride the carriageway, and only bicycles use the pavement', () => {
    for (const z of [-90, -150, -250, -310]) {
      const [rx, rz] = at(108, z),
        [px, pz] = at(101, z);
      expect(canRide(rz, rx, false, true)).toBe(true);
      expect(canRide(pz, px, false, true)).toBe(false);
      expect(canRide(pz, px, false, false)).toBe(true);
    }
    const [x, z] = at(60, -331);
    expect(canRide(z, x, false, true)).toBe(true);
  });
  it('walks the length of both pavements, crosses at the zebras and stays off the hill height', () => {
    for (let z = street.start - 1; z > street.gate + 1; z -= 0.5)
      for (const x of [100.5, 119]) {
        const [wx, wz] = at(x, z);
        expect(canWalk(wx, wz)).toBe(true);
        expect(ground(wz, wx)).toBeCloseTo(0.215);
      }
    for (const c of crossings)
      for (let x = street.left + 0.5; x < street.right - 0.5; x += 0.25) expect(canWalk(...at(x, c))).toBe(true);
    const [rx, rz] = at(110, -200);
    expect(ground(rz, rx)).toBeCloseTo(0.075);
    expect(canWalk(...at(street.rails[0], -150))).toBe(false);
  });
});

describe('Kanti Path', () => {
  it('runs left from the gate road along both pavements, crossing only at the zebras', () => {
    for (let z = -323; z > -370; z -= 0.5) for (const x of [101, 119]) expect(canWalk(...at(x, z))).toBe(true);
    for (let x = -79; x < 149; x += 0.5) {
      expect(canWalk(...at(x, -367.5))).toBe(true);
      expect(canWalk(...at(x, -394))).toBe(true);
    }
    // The divider blocks except at the two crossings.
    expect(canWalk(...at(30, -379))).toBe(false);
    expect(canWalk(...at(-45, -379))).toBe(false);
    for (const x of [86, -15]) for (let z = -371; z > -390; z -= 0.5) expect(canWalk(...at(x, z))).toBe(true);
    // The road is drawn on toward the right and toward Jamal, but closed to walking there.
    expect(canWalk(...at(155, -383))).toBe(false);
    expect(canWalk(...at(-85, -383))).toBe(false);
  });
  it('keeps motorbikes on the road and off the pavements', () => {
    const [x, z] = at(40, -374);
    expect(canRide(z, x, false, true)).toBe(true);
    const [px, pz] = at(40, -393);
    expect(canRide(pz, px, false, true)).toBe(false);
    expect(ground(pz, px)).toBeCloseTo(0.215);
  });
});
