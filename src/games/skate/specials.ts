// Special tricks. Fill the meter, then press Special: one button, anywhere, any height.
// What you are doing decides the kind (in the air or rolling, on a rail, in a manual, on the
// edge of a bowl) and the stick picks which one. In the air, pressing Special again straight
// away turns the trick into a bigger one.
import type { Direction } from './controls';
import type { Grab } from './tricks';

/** Part of a move, between two moments of it (0 is the start and 1 the end). */
type Part = readonly [from: number, to: number];
export type AirMove = {
  name: string;
  points: number;
  duration: number;
  /** Half-turns of the rider and board together, and when. */
  spin?: readonly [...Part, number];
  /** Full somersaults: forward is positive. */
  somersault?: number;
  /** Tips the somersault off to one side. */
  tilt?: number;
  /** Deck rolls, half-turns and end-over-end turns under the rider, each with its moment. */
  deck?: readonly (readonly [...Part, roll: number, turn: number, end: number])[];
  grab?: Grab;
  /** A body shape of its own, in pose.ts. */
  shape?: 'Superman' | 'Coffin' | 'Christ Air' | 'Racket Air' | 'Pizza Guy' | 'Casper';
};
const whole = [0, 1] as const;
const air = {
  indyBack: { name: 'Indy Backflip', points: 3000, duration: 0.95, somersault: -1, grab: 'Indy' },
  kickBack: { name: 'Kickflip Backflip', points: 4200, duration: 1.05, somersault: -1, deck: [[0.08, 0.5, 1, 0, 0]], grab: 'Indy' },
  indyFront: { name: 'Indy Frontflip', points: 3000, duration: 0.95, somersault: 1, grab: 'Indy' },
  superman: { name: 'Kickflip Superman', points: 4000, duration: 1.05, deck: [[0.04, 0.36, 1, 0, 0]], shape: 'Superman' },
  weddleBack: { name: 'Weddle Backflip', points: 3200, duration: 0.95, somersault: -1, grab: 'Weddle' },
  coffin: { name: 'Coffin', points: 3000, duration: 0.95, shape: 'Coffin' },
  mctwist: { name: 'McTwist', points: 5000, duration: 0.95, spin: [...whole, 3], somersault: 1, grab: 'Melon' },
  kickTwist: { name: 'Kickflip McTwist', points: 6500, duration: 1.05, spin: [...whole, 3], somersault: 1, deck: [[0.08, 0.5, 1, 0, 0]], grab: 'Melon' },
  varialTwist: { name: '360 Varial McTwist', points: 7500, duration: 1.12, spin: [...whole, 3], somersault: 1, deck: [[0.08, 0.55, 0, 2, 0]], grab: 'Melon' },
  five40: { name: 'FS 540', points: 4500, duration: 0.95, spin: [...whole, 3], tilt: 0.45, grab: 'Nosegrab' },
  nine: { name: 'The 900', points: 9000, duration: 1.15, spin: [...whole, 5], grab: 'Indy' },
  christ: { name: 'Christ Air', points: 2800, duration: 0.9, shape: 'Christ Air' },
  racket: { name: 'Racket Air', points: 3400, duration: 0.95, shape: 'Racket Air' },
  misty: { name: 'Misty Flip', points: 4500, duration: 0.9, spin: [...whole, 3], somersault: -1, tilt: 0.82, grab: 'Method' },
  pizza: { name: 'Pizza Guy', points: 3600, duration: 1, shape: 'Pizza Guy' },
  bird: { name: 'Ghetto Bird', points: 3500, duration: 0.8, spin: [0.66, 1, 1], deck: [[0, 0.66, 1, -1, 0]] },
  hardLate: { name: 'Hardflip Late Flip', points: 4300, duration: 1, deck: [[0, 0.5, 1, -1, 0], [0.55, 0.95, 1, 0, 0]] },
  underflip: { name: 'Nollie Flip Underflip', points: 4600, duration: 1, deck: [[0, 0.48, 1, 0, 0], [0.52, 0.96, -1, 0, 0]] },
  quad: { name: 'Quad Heelflip', points: 4000, duration: 1, deck: [[0, 0.95, -4, 0, 0]] },
  casper: { name: 'Casper Flip 360 Flip', points: 4800, duration: 1.1, deck: [[0, 0.26, 0.5, 0, 0], [0.5, 0.97, 0.5, 2, 0]], shape: 'Casper' },
} as const satisfies Record<string, AirMove>;
/** By stick direction. Each list runs from the first press of Special to the last. */
export const airSpecials: Record<Direction, readonly AirMove[]> = {
  '': [air.indyBack, air.kickBack],
  '↑': [air.indyFront, air.superman],
  '↓': [air.weddleBack, air.coffin],
  '←': [air.mctwist, air.kickTwist, air.varialTwist],
  '→': [air.five40, air.nine],
  '↑←': [air.christ, air.racket],
  '↑→': [air.misty, air.pizza],
  '↓←': [air.bird, air.hardLate, air.underflip],
  '↓→': [air.quad, air.casper],
};

/** Balance specials: how much they score and how much harder they are to hold than a 50-50. */
export const railSpecials = {
  '': { name: 'Darkslide', points: 3000, wobble: 1.8 },
  '↑': { name: 'Hang Ten Nosegrind', points: 2600, wobble: 1.4 },
  '↓': { name: 'Crail Slide', points: 2600, wobble: 1.4 },
  '←': { name: 'Hurricane', points: 2800, wobble: 1.5 },
  '→': { name: 'Fandangle', points: 2800, wobble: 1.5 },
  '↑←': { name: 'Fingerflip Crooks', points: 3200, wobble: 1.6 },
  '↑→': { name: 'Ho-Ho', points: 3400, wobble: 1.8 },
  '↓←': { name: 'One Foot Smith', points: 2700, wobble: 1.5 },
  '↓→': { name: 'Heelflip Darkslide', points: 3600, wobble: 1.9 },
} as const satisfies Record<Direction, object>;
export type RailSpecial = (typeof railSpecials)[Direction]['name'];

const hands = { name: 'Handstand Manual', points: 2500, wobble: 1.5 } as const,
  nose = { name: 'One Foot Nose Manual', points: 2800, wobble: 1.6 } as const,
  rusty = { name: 'Rusty Slide Manual', points: 2600, wobble: 1.5 } as const;
export const manualSpecials = {
  '': hands,
  '←': hands,
  '→': hands,
  '↑': nose,
  '↑←': nose,
  '↑→': nose,
  '↓': rusty,
  '↓←': rusty,
  '↓→': rusty,
} as const satisfies Record<Direction, object>;
export type ManualSpecial = (typeof manualSpecials)[Direction]['name'];
export const lipSpecial = { name: 'Hardflip Nose Pick', points: 3000, wobble: 1.5 } as const;

/** Points that fill the meter, seconds of just rolling before it drains, and how fast it drains. */
export const meter = { full: 3000, grace: 4, drain: 5 };
