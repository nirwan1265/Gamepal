// Every ordinary skateboard trick, by what you are doing when you press the button.
// Each table is read with the stick: '' is the stick at rest, '↑' is forward, and so on.
// To add a trick, give it a row here and, if the body does something new, a row in pose.ts.
// The tricks that need a full meter are in specials.ts.
import type { Direction, Grab as FirstGrab, Grind as FirstGrind } from './controls';

type Pick<T extends string> = Record<Direction, T>;

// ---------------------------------------------------------------------------
// Flips: score, seconds, deck rolls, half-turns and end-over-end turns.
export const flips = {
  Kickflip: [150, 0.44, 1, 0, 0],
  'Double Kickflip': [380, 0.62, 2, 0, 0],
  'Triple Kickflip': [650, 0.78, 3, 0, 0],
  Heelflip: [150, 0.44, -1, 0, 0],
  'Double Heelflip': [380, 0.62, -2, 0, 0],
  'Triple Heelflip': [650, 0.78, -3, 0, 0],
  'Pop Shuvit': [120, 0.38, 0, 1, 0],
  '360 Shuvit': [260, 0.52, 0, 2, 0],
  '540 Shuvit': [420, 0.66, 0, 3, 0],
  'Tre Flip': [360, 0.63, 1, 2, 0],
  '540 Flip': [520, 0.76, 1, 3, 0],
  Impossible: [340, 0.6, 0, 0, 1],
  'Double Impossible': [580, 0.76, 0, 0, 2],
  'Triple Impossible': [850, 0.92, 0, 0, 3],
  'Varial Kickflip': [260, 0.54, 1, 1, 0],
  'Varial Heelflip': [260, 0.54, -1, -1, 0],
  Laserflip: [440, 0.65, -1, -2, 0],
  'Inward Heelflip': [310, 0.58, -1, 1, 0],
  '360 Inward Heelflip': [480, 0.68, -1, 2, 0],
  Hardflip: [300, 0.58, 1, -1, 0],
  '360 Hardflip': [480, 0.68, 1, -2, 0],
  // Late flips: the second flip of a jump.
  'Back Foot Flip': [220, 0.44, 1, 0, 0],
  Fingerflip: [340, 0.56, 1, 0, 0],
  'Back Foot Heelflip': [220, 0.44, -1, 0, 0],
  'Front Foot Impossible': [420, 0.6, 0, 0, -1],
  'Ollie Airwalk': [260, 0.48, 0, 0, 0],
  'Airwalk Late Shuvit': [440, 0.66, 0, 1, 0],
  'Sal Flip': [360, 0.54, 0, 2, 0],
  '360 Sal Flip': [560, 0.72, 0, 4, 0],
  'Ollie North': [240, 0.44, 0, 0, 0],
  'Ollie North Back Foot Flip': [460, 0.66, 1, 0, 0],
  'FS Shuvit': [160, 0.38, 0, -1, 0],
  '360 FS Shuvit': [320, 0.52, 0, -2, 0],
  '180 Varial': [180, 0.4, 0, 1, 0],
  '360 Varial': [340, 0.54, 0, 2, 0],
  'Heelflip Varial Lien': [440, 0.64, -1, 1, 0],
} as const;
export type Trick = keyof typeof flips;
/** Tapping Flip again turns a flip into the next one along. */
export const biggerFlip: Partial<Record<Trick, Trick>> = {
  Kickflip: 'Double Kickflip',
  'Double Kickflip': 'Triple Kickflip',
  Heelflip: 'Double Heelflip',
  'Double Heelflip': 'Triple Heelflip',
  'Pop Shuvit': '360 Shuvit',
  '360 Shuvit': '540 Shuvit',
  'Tre Flip': '540 Flip',
  Impossible: 'Double Impossible',
  'Double Impossible': 'Triple Impossible',
  'Varial Kickflip': 'Tre Flip',
  'Varial Heelflip': 'Laserflip',
  'Inward Heelflip': '360 Inward Heelflip',
  Hardflip: '360 Hardflip',
  'Back Foot Flip': 'Fingerflip',
  'Ollie Airwalk': 'Airwalk Late Shuvit',
  'Sal Flip': '360 Sal Flip',
  'Ollie North': 'Ollie North Back Foot Flip',
  'FS Shuvit': '360 FS Shuvit',
  '180 Varial': '360 Varial',
};
/** The second flip of one jump. */
export const lateFlips: Pick<Trick> = {
  '': 'Back Foot Flip',
  '↑': 'Front Foot Impossible',
  '↓': 'Ollie Airwalk',
  '←': 'Sal Flip',
  '→': 'Back Foot Heelflip',
  '↑←': 'Ollie North',
  '↑→': 'FS Shuvit',
  '↓←': '180 Varial',
  '↓→': 'Heelflip Varial Lien',
};

// ---------------------------------------------------------------------------
// Grabs. Tapping Grab twice gives the second one.
export const secondGrab = {
  Indy: 'Indy Nosebone',
  Weddle: 'Rocket Air',
  Tailgrab: 'Benihana',
  Melon: 'Cannonball',
  Stalefish: 'Del Mar Indy',
  Method: 'Judo Air',
  Nosegrab: 'Airwalk',
  'Japan Air': 'Crooked Cop',
  Madonna: 'Roast Beef',
} as const satisfies Record<FirstGrab, string>;
export type Grab = FirstGrab | (typeof secondGrab)[FirstGrab];

// ---------------------------------------------------------------------------
// On a rail, Grind uses the table in controls.ts and Slide uses this one.
export const slides = {
  '': 'Boardslide',
  '↑': 'Noseslide',
  '↓': 'Tailslide',
  '←': 'Boardslide',
  '→': 'Lipslide',
  '↑←': 'Nosebluntslide',
  '↑→': 'Nosebluntslide',
  '↓←': 'Tailbluntslide',
  '↓→': 'Tailbluntslide',
} as const satisfies Record<Direction, string>;
export type Grind = FirstGrind | (typeof slides)[Direction];

// ---------------------------------------------------------------------------
// Balancing in a manual, Grab does these.
export const freestyle = {
  '': 'One Foot Manual',
  '↑': 'Pogo',
  '↓': 'Casper',
  '←': 'Truck Stand',
  '→': 'Rail Stand',
  '↑←': 'Switch Foot Pogo',
  '↑→': 'Handstand',
  '↓←': 'Anti Casper',
  '↓→': 'Wrap Around',
} as const satisfies Record<Direction, string>;
export type Freestyle = (typeof freestyle)[Direction];

// ---------------------------------------------------------------------------
// Stopped on the edge of a bowl or ramp: Stall and Plant.
export const stalls = {
  '': 'Axle Stall',
  '↑': 'Nose Stall',
  '↓': 'Blunt to Fakie',
  '←': 'Rock to Fakie',
  '→': 'Disaster',
  '↑←': 'Nose Pick',
  '↑→': 'FS Noseblunt',
  '↓←': 'BS Boneless',
  '↓→': 'Tail Stall',
} as const satisfies Record<Direction, string>;
export const plants = {
  '': 'Invert',
  '↑': 'One Foot Invert',
  '↓': 'Tuck-knee Invert',
  '←': 'Andrecht Invert',
  '→': 'Eggplant',
  '↑←': 'Gymnast Plant',
  '↑→': 'Reacharound Invert',
  '↓←': 'Varial Invert to Fakie',
  '↓→': 'The Switcheroo',
} as const satisfies Record<Direction, string>;
export type Lip = (typeof stalls)[Direction] | (typeof plants)[Direction];

// ---------------------------------------------------------------------------
/** Ways off the ground: extra upward speed and points. */
export const takeoffs = {
  Ollie: [0, 60],
  Nollie: [0, 90],
  Boneless: [0.7, 140],
  'No Comply': [0.2, 120],
  Fastplant: [0.5, 130],
} as const;
export type Takeoff = keyof typeof takeoffs;
export const takeoffFor: Partial<Record<Direction, Takeoff>> = {
  '↓': 'Boneless',
  '↓←': 'No Comply',
  '↓→': 'Fastplant',
};
