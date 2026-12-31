import { handstand } from './specials';
import type { Grab } from './controls';
import { height } from './park';
import { flipPhase, tricks, type Rider } from './engine';

// Deck pitch, quarter turns across the rail, lateral truck offset in metres.
const grinds: Record<NonNullable<Rider['grind']>, [number, number, number]> = {
  Darkslide: [0, 1, 0],
  '50-50': [0, 0, 0],
  Nosegrind: [-0.23, 0, 0],
  '5-0': [0.23, 0, 0],
  Boardslide: [0, 1, 0],
  Lipslide: [0, -1, 0],
  Crooked: [-0.19, 0.32, -0.1],
  Overcrook: [-0.19, -0.32, 0.1],
  Feeble: [0.17, -0.38, -0.13],
  Smith: [-0.17, 0.38, 0.13],
};
// Which hand reaches, board roll, nose lift, twist. Zero extends both arms.
const grabs: Record<Grab, [number, number, number, number]> = {
  Indy: [-1, 0.28, 0.12, 0],
  Melon: [1, -0.34, 0.21, 0.22],
  Weddle: [1, 0.36, -0.16, -0.23],
  Stalefish: [-1, -0.42, 0.14, -0.26],
  Method: [1, -0.81, 0.35, 0.51],
  'Japan Air': [1, 0.64, -0.35, 0.63],
  'Christ Air': [0, 1.14, 0.08, 0.08],
  Nosegrab: [1, 0.05, 0.55, 0],
  Tailgrab: [-1, 0.05, -0.55, 0],
};
// Grip centres in deck-local metres, including the raised nose and tail.
const grips: Record<Grab, [number, number]> = {
  Indy: [-0.17, -0.06],
  Melon: [0.17, 0.08],
  Weddle: [-0.17, 0.12],
  Stalefish: [0.17, -0.14],
  Method: [0.17, 0.04],
  'Japan Air': [-0.17, 0.16],
  'Christ Air': [0, 0],
  Nosegrab: [0, 0.565],
  Tailgrab: [0, -0.565],
};
function ease(n: number) {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
}

export function skatePose(r: Rider, slope: number) {
  const air = r.mode === 'air';
  const [tilt, cross, offset] = r.grind ? grinds[r.grind] : [0, 0, 0];
  const move = r.stunt?.name;
  const t = r.stunt ? Math.min(1, (r.elapsed - r.stuntAt) / r.stunt.duration) : 0;
  const phase = t * t * (3 - 2 * t);
  const tuck = Math.sin(Math.PI * phase);
  const bird = move === 'Ghetto Bird';
  const hardflip = bird ? Math.min(1, phase / 0.66) : 0;
  const rotation = bird ? Math.max(0, (phase - 0.66) / 0.34) : phase * (move === 'The 900' ? 5 : 3);
  const release = air && !move && !r.flip && r.elapsed - r.releasedAt < 0.15 ? r.releasedGrab : null;
  const grab =
    move === 'Misty Flip'
      ? 'Method'
      : move === 'The 900'
        ? 'Indy'
        : move === 'McTwist'
          ? 'Melon'
          : (r.grab ?? release);
  const [hand, bank, lift, twist] = grab ? grabs[grab] : [0, 0, 0, 0];
  const [gripX, gripZ] = grab ? grips[grab] : [0, 0];
  const clearance = r.y - height(r.x, r.z);
  const landing = air && r.vy < 0 ? ease(clearance / Math.max(0.38, -r.vy * 0.13)) : 1;
  const hold = ease(((release ? r.releasedAt : r.elapsed) - r.grabAt) / 0.15);
  const reach =
    r.grab || release
      ? hold * landing * (release ? 1 - ease((r.elapsed - r.releasedAt) / 0.15) : 1)
      : grab
        ? ease(t / 0.26) * ease((1 - t) / 0.26)
        : 0;
  const stand = r.manual === 'Handstand Manual' ? Math.min(1, r.held / handstand.duration) : 0;
  const dark = r.grind === 'Darkslide' ? Math.min(1, r.held / 0.14) : 0;
  const [, , roll, turn, end] = r.flip ? tricks[r.flip] : [0, 0, 0, 0, 0];
  const from = r.flip ? r.upgradeFrom : null;
  const spin = flipPhase(r.progress, !!from) * Math.PI * 2;
  const remaining = 2 * Math.PI - spin;
  // Upgrading to a double continues the same flick. Feet separate only while the board turns.
  const age = r.elapsed - r.flipAt;
  const flick = r.flip
    ? ease(age / 0.105) * ease((0.28 - age) / 0.175)
    : bird
      ? Math.sin(Math.PI * hardflip)
      : 0;
  const liftFeet = r.flip
    ? ease(age / 0.095) * ease((1 - r.progress) / 0.21)
    : bird
      ? Math.sin(Math.PI * hardflip)
      : 0;
  const compress = Math.sin(Math.PI * ease((r.elapsed - r.landedAt) / 0.24));
  const airborne = air ? ease(r.held / 0.13) * landing : 0;
  const revert = Math.min(1, (r.elapsed - r.revertAt) / 0.26);
  const pitch = slope * (1 - airborne) + Math.atan2(r.vy, r.speed + 5) * 0.42 * airborne;
  const manual = r.manual && r.manual !== 'Handstand Manual' ? (r.manual === 'Manual' ? 1 : -1) * 0.22 : 0;
  return {
    x: r.x + offset,
    y: r.y + Math.abs(tilt + manual) * 0.35,
    yaw:
      r.yaw +
      r.spin +
      rotation * Math.PI -
      stand * 1.15 +
      (cross * Math.PI) / 2 +
      twist * reach +
      (revert < 1 ? revert * Math.PI : 0),
    pitch: pitch + tilt + manual + lift * reach,
    air: airborne * 0.65 + (air ? 0 : 0.71 * compress),
    flick: flick * (roll < 0 ? -1 : 1),
    liftFeet: liftFeet * (end ? 1.78 : 1),
    gripX,
    gripZ,
    bank: bank * reach,
    roll: Math.PI * (2 * hardflip + dark) + roll * spin + (from?.roll ?? 0) * remaining + bank * reach,
    turn: -Math.PI * hardflip + (turn * spin + (from?.turn ?? 0) * remaining) / 2,
    end: end * spin,
    invert: (move === 'McTwist' ? 1 : move === 'Misty Flip' ? -1 : 0) * phase * 2 * Math.PI,
    axisTilt: move === 'Misty Flip' ? tuck * 0.82 : 0,
    stand,
    hand,
    reach,
  };
}
