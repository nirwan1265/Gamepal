// How every skateboard trick looks: where the board and the rider's body go.
// The names come from controls.ts, tricks.ts and specials.ts; the engine says what is happening
// and for how long. Drawing is in kathmandu/renderSkate.ts.
import { mix, pose, type Pose } from '../../character/moves';
import type { Manual } from './controls';
import { flipPhase, type Rider } from './engine';
import { height } from './park';
import type { AirMove, ManualSpecial, lipSpecial } from './specials';
import { flips, type Freestyle, type Grab, type Lip, type Trick } from './tricks';

const { PI } = Math;
function ease(n: number) {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
}
/** How far through a part of a move we are. */
const during = (t: number, from: number, to: number) => ease((t - from) / (to - from));
const standing = pose({});

// ---------------------------------------------------------------------------
// Grabs: which hand reaches (1 front, -1 back, 2 nose and tail, 3 both on the nose), how the
// board tips sideways, how far its nose lifts, how the rider twists, the place the hand holds
// in metres from the middle of the deck, and what the legs do. Pairs are [front, back].
type Hold = { hand: number; bank: number; lift: number; twist: number; grip: [number, number]; body?: Pose };
const hold = (hand: number, bank: number, lift: number, twist: number, grip: [number, number], body?: Pose): Hold => ({
  hand,
  bank,
  lift,
  twist,
  grip,
  body,
});
const grabs: Record<Grab, Hold> = {
  Indy: hold(-1, 0.28, 0.12, 0, [-0.17, -0.06]),
  Melon: hold(1, -0.34, 0.21, 0.22, [0.17, 0.08]),
  Weddle: hold(1, 0.36, -0.16, -0.23, [-0.17, 0.12]),
  Stalefish: hold(-1, -0.42, 0.14, -0.26, [0.17, -0.14]),
  Method: hold(1, -0.81, 0.35, 0.51, [0.17, 0.04]),
  'Japan Air': hold(1, 0.64, -0.35, 0.63, [-0.17, 0.16]),
  Nosegrab: hold(1, 0.05, 0.55, 0, [0, 0.565]),
  Tailgrab: hold(-1, 0.05, -0.55, 0, [0, -0.565]),
  Madonna: hold(1, -0.2, 0.42, 0.3, [0, 0.565], pose({ thigh: [-48, 0], legOut: [26, 0], knee: [4, 24] })),
  'Indy Nosebone': hold(-1, 0.2, -0.62, 0.12, [-0.17, -0.06], pose({ legOut: [22, 0] })),
  'Rocket Air': hold(3, 0, 0.72, 0, [0.1, 0.5], pose({ legOut: [-30, 16], knee: [30, 30] })),
  Benihana: hold(-1, 0.1, -0.35, -0.2, [0, -0.565], pose({ thigh: [12, -20], legOut: [0, 52], knee: [24, 4] })),
  Cannonball: hold(2, 0, 0.05, 0, [0, 0.565], pose({ thigh: [18, 18], knee: [40, 40] })),
  'Del Mar Indy': hold(-1, 0.95, 0.3, -0.55, [-0.17, -0.06], pose({ thigh: [20, 34], knee: [20, 46] })),
  'Judo Air': hold(-1, -0.2, 0.3, 0.2, [0.17, -0.1], pose({ thigh: [84, 0], legOut: [30, 0], knee: [6, 30] })),
  Airwalk: hold(1, 0.1, 0.4, 0, [0, 0.565], pose({ thigh: [62, -58], legOut: [20, 26], knee: [8, 10] })),
  'Crooked Cop': hold(1, 0.8, 0.15, -0.7, [-0.17, 0.12], pose({ thigh: [30, 10], legOut: [-14, -12], knee: [54, 40] })),
  'Roast Beef': hold(-1, -0.6, 0.02, 0.1, [0.17, -0.02], pose({ legOut: [24, 24], knee: [30, 30] })),
};
/** The front hand crosses to the nose: only for the Crail Slide. */
const crail = hold(-1, 0.1, 0.12, 0.3, [0, 0.565]);

// ---------------------------------------------------------------------------
// Rails: deck pitch, quarter turns across the rail, and metres from the rail to the middle of
// the board (along the deck when it is turned across).
type RailLook = { tilt: number; cross: number; offset: number; body?: Pose; grab?: Hold; hands?: boolean; dark?: boolean; intro?: [number, number]; forward?: number };
const onRail = (tilt: number, cross: number, offset: number, more: Partial<RailLook> = {}): RailLook => ({ tilt, cross, offset, ...more });
const grinds: Record<NonNullable<Rider['grind']>, RailLook> = {
  '50-50': onRail(0, 0, 0),
  Nosegrind: onRail(-0.23, 0, 0),
  '5-0': onRail(0.23, 0, 0),
  Boardslide: onRail(0, 1, 0),
  Lipslide: onRail(0, -1, 0),
  Crooked: onRail(-0.19, 0.32, -0.1),
  Overcrook: onRail(-0.19, -0.32, 0.1),
  Feeble: onRail(0.17, -0.38, -0.13),
  Smith: onRail(-0.17, 0.38, 0.13),
  Noseslide: onRail(-0.12, 1, -0.44),
  Tailslide: onRail(0.12, 1, 0.44),
  Nosebluntslide: onRail(-0.72, 1, -0.3),
  Tailbluntslide: onRail(0.72, 1, 0.3),
  Darkslide: onRail(0, 1, 0, { dark: true }),
  'Heelflip Darkslide': onRail(0, 1, 0, { dark: true, intro: [-1, 0] }),
  'Hang Ten Nosegrind': onRail(-0.3, 0, 0, { forward: 0.27, body: pose({ legOut: [-6, -14], armOut: [40, 40], lean: -8 }) }),
  'Crail Slide': onRail(0.14, 1, 0.44, { grab: crail }),
  Hurricane: onRail(0.24, 1.72, 0.12, { body: pose({ armOut: [50, 20], twist: 26 }) }),
  Fandangle: onRail(-0.24, 2.36, -0.12, { grab: grabs.Indy, body: pose({ thigh: [50, 0], knee: [10, 0] }) }),
  'Fingerflip Crooks': onRail(-0.19, 0.32, -0.1, { intro: [1, 0] }),
  'Ho-Ho': onRail(0, 0, 0, { hands: true }),
  'One Foot Smith': onRail(-0.22, 0.38, 0.13, { body: pose({ thigh: [0, 72], legOut: [0, 26], knee: [0, 12] }) }),
};

// ---------------------------------------------------------------------------
// Manuals and freestyle: how the board stands under the rider, and how high both are.
type Stand = { pitch?: number; roll?: number; up?: number; rider?: number; hop?: number; spin?: number; hands?: boolean; body?: Pose };
const manuals: Record<Manual | Freestyle | ManualSpecial, Stand> = {
  Manual: { pitch: 0.22 },
  'Nose Manual': { pitch: -0.22 },
  'One Foot Manual': { pitch: 0.25, body: pose({ thigh: [66, 0], legOut: [24, 0], knee: [22, 0] }) },
  Pogo: { pitch: PI / 2, up: 0.5, rider: 0.4, hop: 0.2, body: pose({ thigh: [0, 40], knee: [0, 80] }) },
  'Switch Foot Pogo': { pitch: -PI / 2, up: 0.5, rider: 0.4, hop: 0.2, body: pose({ thigh: [40, 0], knee: [80, 0] }) },
  'Wrap Around': { pitch: PI / 2, up: 0.5, rider: 0.4, spin: 5.2, body: pose({ thigh: [0, 62], legOut: [0, 30], knee: [0, 20], armOut: [30, 30] }) },
  Casper: { pitch: 0.24, roll: PI, up: 0.14, rider: 0.1, body: pose({ thigh: [14, 0], legOut: [12, 0], knee: [12, 0] }) },
  'Anti Casper': { pitch: -0.24, roll: PI, up: 0.14, rider: 0.1, body: pose({ thigh: [0, 14], legOut: [0, 12], knee: [0, 12] }) },
  'Truck Stand': { pitch: 1.12, up: 0.42, rider: 0.34, body: pose({ thigh: [36, 0], knee: [56, 0] }) },
  'Rail Stand': { roll: PI / 2, up: 0.13, rider: 0.24 },
  Handstand: { hands: true },
  'Handstand Manual': { pitch: 0.18, hands: true, body: pose({ legOut: [52, 52] }) },
  'One Foot Nose Manual': { pitch: -0.26, body: pose({ thigh: [0, -38], legOut: [0, 40], knee: [0, 6], armOut: [36, 36], lean: 14 }) },
  'Rusty Slide Manual': { pitch: 0.42, roll: 0.5, body: pose({ thigh: [58, 0], legOut: [34, 0], knee: [4, 0], armOut: [20, 60], lean: -14 }) },
};

// ---------------------------------------------------------------------------
// The edge of a bowl. Stalls stand on it; plants are upside down on one hand.
type LipLook = { pitch: number; cross?: number; out?: number; up?: number; grab?: Hold; invert?: number; hands?: boolean; flip?: [number, number]; body?: Pose };
const lips: Record<Lip | typeof lipSpecial.name, LipLook> = {
  'Axle Stall': { pitch: 0, cross: 1, out: 0.15, up: 0.08 },
  'Nose Stall': { pitch: -0.5, out: -0.2, up: 0.2 },
  'Tail Stall': { pitch: 0.12, cross: 2, out: -0.3, up: 0.06 },
  'Blunt to Fakie': { pitch: 1.1, out: 0.12, up: 0.42 },
  'Rock to Fakie': { pitch: 0.12, out: 0.36, up: 0.08 },
  Disaster: { pitch: 0.14, cross: 2, out: 0.3, up: 0.08 },
  'Nose Pick': { pitch: -0.42, out: -0.15, up: 0.2, grab: grabs.Indy },
  'FS Noseblunt': { pitch: -1.1, cross: 1.7, out: 0.1, up: 0.42 },
  'BS Boneless': { pitch: 0.3, out: 0.1, up: 0.42, grab: grabs.Melon, body: pose({ thigh: [-10, 30], legOut: [30, 0], knee: [0, 30] }) },
  Invert: { pitch: 0, invert: 1, grab: grabs.Melon },
  'One Foot Invert': { pitch: 0, invert: 1, grab: grabs.Melon, body: pose({ thigh: [0, 60], legOut: [0, 40], knee: [0, 6] }) },
  'Tuck-knee Invert': { pitch: 0, invert: 1, grab: grabs['Roast Beef'], body: pose({ thigh: [40, 40], knee: [84, 84] }) },
  'Andrecht Invert': { pitch: 0.2, invert: 0.92, grab: grabs.Method },
  Eggplant: { pitch: 0, invert: -0.95, grab: grabs.Indy },
  'Gymnast Plant': { pitch: 0, hands: true },
  'Reacharound Invert': { pitch: -0.2, invert: 1, grab: grabs.Tailgrab },
  'Varial Invert to Fakie': { pitch: 0, invert: 1, grab: grabs.Nosegrab, flip: [0, 1] },
  'The Switcheroo': { pitch: 0, invert: 1, grab: grabs.Weddle, body: pose({ legOut: [20, 20] }) },
  'Hardflip Nose Pick': { pitch: -0.45, out: -0.15, up: 0.24, grab: grabs.Weddle, flip: [1, -1] },
};

// ---------------------------------------------------------------------------
// Body shapes of their own for a few specials, and where the board goes: metres to the side,
// up and forward of the rider's feet, and its tilt.
type Shape = { body: Pose; deck: [side: number, up: number, forward: number]; roll?: number; pitch?: number; turns?: number };
const shapes: Record<NonNullable<AirMove['shape']>, Shape> = {
  // Flat out behind the nose of the board, like flying.
  Superman: { body: pose({ lean: 78, legOut: [-80, 78], armOut: [120, 118], head: -40, drop: -0.2 }), deck: [0, 0.72, 0.95], pitch: 1.25 },
  // Lying on the board with arms crossed.
  Coffin: { body: pose({ lean: -80, legOut: [84, -82], arm: [48, 48], elbow: [110, 110], armOut: [-44, -44], head: 14, drop: 1.12 }), deck: [0, 0, 0.1] },
  'Christ Air': { body: pose({ legOut: [-12, -12], armOut: [48, 48], head: -14 }), deck: [-0.86, 0.72, -0.1], roll: 1.35, pitch: 0.4 },
  'Racket Air': { body: pose({ thigh: [58, 40], knee: [92, 92], armOut: [20, 40] }), deck: [-0.2, 0.62, -0.78], roll: 1.4, pitch: -0.5, turns: 1 },
  // The board on a flat hand above the head, like a waiter with a tray.
  'Pizza Guy': { body: pose({ thigh: [30, 44], knee: [50, 78], armOut: [6, 122], head: -12 }), deck: [0, 1.95, -0.3], turns: 2 },
  Casper: { body: pose({ thigh: [16, 0], knee: [30, 20], armOut: [16, 16] }), deck: [0, 0, 0] },
};
/** Legs and hands during the late flips, and during ways of jumping. */
const flipBody: Partial<Record<Trick, { body?: Pose; hand?: Hold }>> = {
  'Ollie Airwalk': { body: grabs.Airwalk.body },
  'Airwalk Late Shuvit': { body: grabs.Airwalk.body },
  'Ollie North': { body: pose({ thigh: [62, 0], legOut: [44, 0], knee: [4, 24] }) },
  'Ollie North Back Foot Flip': { body: pose({ thigh: [62, 0], legOut: [44, 0], knee: [4, 24] }) },
  'Back Foot Flip': { body: pose({ thigh: [20, 46], knee: [40, 14] }) },
  'Back Foot Heelflip': { body: pose({ thigh: [20, -34], knee: [40, 10] }) },
  'Sal Flip': { hand: grabs.Nosegrab },
  '360 Sal Flip': { hand: grabs.Nosegrab },
  Fingerflip: { hand: grabs.Nosegrab },
  '180 Varial': { hand: grabs.Indy },
  '360 Varial': { hand: grabs.Indy },
  'Heelflip Varial Lien': { hand: grabs.Melon },
};
const takeoffBody = {
  Boneless: { body: pose({ thigh: [-6, 40], legOut: [34, 0], knee: [0, 40] }), hand: grabs.Indy },
  'No Comply': { body: pose({ thigh: [-24, 20], legOut: [30, 0], knee: [0, 30] }), hand: undefined },
  Fastplant: { body: pose({ thigh: [10, -20], legOut: [0, 40], knee: [30, 0] }), hand: grabs.Melon },
};

// ---------------------------------------------------------------------------
type Spot = {
  yaw: number;
  somersault: number;
  tilt: number;
  roll: number;
  turn: number;
  end: number;
  lift: number;
  reach: number;
  deck: [number, number, number];
};
/** A special in the air at a moment, 0 to 1. */
function special(move: AirMove, t: number): Spot {
  const whole = ease(t);
  const shape = move.shape ? shapes[move.shape] : undefined;
  const flying = during(t, 0.12, 0.38) * (1 - during(t, 0.68, 0.94));
  const spot: Spot = {
    yaw: move.spin ? during(t, move.spin[0], move.spin[1]) * move.spin[2] * PI : 0,
    somersault: (move.somersault ?? 0) * whole * 2 * PI,
    tilt: (move.tilt ?? 0) * Math.sin(PI * whole),
    roll: (shape?.roll ?? 0) * flying,
    turn: (shape?.turns ?? 0) * 2 * PI * during(t, 0.3, 0.76),
    end: (shape?.pitch ?? 0) * flying,
    lift: 0,
    reach: 0,
    deck: (shape?.deck ?? [0, 0, 0]).map((v) => v * flying) as Spot['deck'],
  };
  let turned = 0;
  for (const [from, to, roll, turn, end] of move.deck ?? []) {
    const k = during(t, from, to);
    spot.roll += roll * 2 * PI * k;
    spot.turn += turn * PI * k;
    spot.end += end * 2 * PI * k;
    spot.lift = Math.max(spot.lift, Math.sin(PI * k));
    turned = Math.max(turned, to);
  }
  if (move.grab) spot.reach = during(t, Math.max(0, turned - 0.04), turned + 0.24) * (1 - during(t, 0.76, 0.98));
  return spot;
}
function blend(a: Spot, b: Spot, k: number): Spot {
  const at = (x: number, y: number) => x + (y - x) * k;
  return {
    yaw: at(a.yaw, b.yaw),
    somersault: at(a.somersault, b.somersault),
    tilt: at(a.tilt, b.tilt),
    roll: at(a.roll, b.roll),
    turn: at(a.turn, b.turn),
    end: at(a.end, b.end),
    lift: at(a.lift, b.lift),
    reach: at(a.reach, b.reach),
    deck: a.deck.map((v, i) => at(v, b.deck[i])) as Spot['deck'],
  };
}

export function skatePose(r: Rider, slope: number) {
  const air = r.mode === 'air';
  const now = r.elapsed;
  const rail = r.grind ? grinds[r.grind] : undefined;
  const stance = r.manual ? manuals[r.manual] : undefined;
  const lip = r.lip ? lips[r.lip] : undefined;
  const settled = ease((now - r.moveAt) / 0.2); // into a balance trick
  const move = r.stunt;
  const t = move ? Math.min(1, (now - r.stuntAt) / move.duration) : 0;
  let spot = move ? special(move, t) : undefined;
  if (spot && r.stuntFrom) {
    const before = special(r.stuntFrom, Math.min(1, (now - r.stuntAt) / r.stuntFrom.duration));
    spot = blend(before, spot, ease((now - r.biggerAt) / 0.22));
  }

  // Which hold the hands are in, and how firmly.
  const release = air && !move && !r.flip && now - r.releasedAt < 0.15 ? r.releasedGrab : null;
  const clearance = r.y - height(r.x, r.z);
  const landing = air && r.vy < 0 && !move ? ease(clearance / Math.max(0.38, -r.vy * 0.13)) : 1;
  const flipped = r.flip ? flipBody[r.flip] : undefined;
  const leaving = air && !r.flip && !r.grab && !move && r.takeoff && r.takeoff in takeoffBody ? takeoffBody[r.takeoff as keyof typeof takeoffBody] : undefined;
  const age = now - r.flipAt;
  const flipHold = flipped?.hand ? ease(age / 0.1) * ease((1 - r.progress) / 0.25) : 0;
  const kickoff = leaving ? Math.sin(PI * ease((now - r.takeoffAt) / 0.34)) : 0;
  let grab: Hold | undefined, reach = 0;
  if (r.grab || release) {
    grab = grabs[(r.grab ?? release)!];
    reach =
      ease(((release ? r.releasedAt : now) - r.grabAt) / 0.15) *
      landing *
      (release ? 1 - ease((now - r.releasedAt) / 0.15) : 1);
  } else if (move?.grab) [grab, reach] = [grabs[move.grab], spot!.reach];
  else if (flipHold) [grab, reach] = [flipped!.hand, flipHold];
  else if (rail?.grab) [grab, reach] = [rail.grab, settled];
  else if (lip?.grab) [grab, reach] = [lip.grab, settled];
  else if (leaving?.hand && kickoff > 0.01) [grab, reach] = [leaving.hand, kickoff];
  const { hand, bank, lift, twist, grip } = grab ?? hold(0, 0, 0, 0, [0, 0]);

  // Ordinary flips.
  const [, , roll, turn, end] = r.flip ? flips[r.flip] : [0, 0, 0, 0, 0];
  const from = r.flip ? r.upgradeFrom : null;
  const spin = flipPhase(r.progress, !!from) * PI * 2;
  const remaining = 2 * PI - spin;
  const flick = r.flip ? ease(age / 0.105) * ease((0.28 - age) / 0.175) : 0;
  const liftFeet = r.flip ? ease(age / 0.095) * ease((1 - r.progress) / 0.21) : (spot?.lift ?? 0);

  const compress = Math.sin(PI * ease((now - r.landedAt) / 0.24));
  const airborne = air ? ease(r.held / 0.13) * landing : 0;
  const revert = Math.min(1, (now - r.revertAt) / 0.26);
  // Landing backward: come round to the front on the ground.
  const pivot = r.pivotAt >= 0 ? PI * (1 - ease((now - r.pivotAt) / 0.3)) : 0;
  const hands = !!(rail?.hands || stance?.hands || lip?.hands);
  const stand = hands ? settled : 0;
  const cross = ((rail?.cross ?? 0) + (lip?.cross ?? 0)) * settled;
  const intro = rail?.intro ? ease((now - r.moveAt) / 0.34) - 1 : 0; // a flip into a grind
  const dark = rail?.dark ? ease((now - r.moveAt) / 0.14) : 0;
  const lipFlip = lip?.flip ? 1 - ease((now - r.moveAt) / 0.4) : 0;
  const hop = stance?.hop ? Math.abs(Math.sin((now - r.moveAt) * 6.5)) * stance.hop : 0;
  const upside = lip?.invert ? settled : 0;
  const onWall = r.mode === 'wall' ? ease(r.held / 0.16) : 0;
  const wallBank = onWall * Math.sign(Math.sin(r.yaw)) * 1.2;

  // The body's own shape: whichever trick has one, eased in and out.
  const shape = move?.shape ? shapes[move.shape] : undefined;
  let body: Pose | undefined, shaped = 0;
  if (shape) [body, shaped] = [shape.body, during(t, 0.08, 0.32) * (1 - during(t, 0.72, 0.96))];
  else if (grab?.body) [body, shaped] = [grab.body, reach];
  else if (rail?.body) [body, shaped] = [rail.body, settled];
  else if (stance?.body) [body, shaped] = [stance.body, settled];
  else if (flipped?.body) [body, shaped] = [flipped.body, ease(age / 0.12) * ease((1 - r.progress) / 0.3)];
  else if (leaving) [body, shaped] = [leaving.body, kickoff];
  if (lip?.body) [body, shaped] = [lip.body, settled];
  if (upside) {
    // The free arm reaches down to the coping.
    const plant = pose({ armOut: hand > 0 ? [0, 62] : [62, 0] });
    body = (body ?? standing).map((v, i) => v + plant[i]);
    shaped = settled;
  }

  const lipped = lip ? settled : 0;
  const ground = slope * (1 - airborne) * (1 - lipped) * (r.mode === 'wall' ? 0 : 1);
  const pitch = ground + Math.atan2(r.vy, r.speed + 5) * 0.42 * airborne * (move ? 0.3 : 1);
  const tilt = (rail?.tilt ?? 0) + (lip?.pitch ?? 0) * settled;
  // Manuals tip the rider too. Standing the board up on its end moves only the board.
  const rocking = stance && Math.abs(stance.pitch ?? 0) < 0.6 ? (stance.pitch ?? 0) * settled : 0;
  const upended = stance && !rocking ? (stance.pitch ?? 0) * settled : 0;
  const sideways = (rail?.offset ?? 0) * (Math.abs(rail?.cross ?? 0) > 0.9 ? Math.cos(r.yaw) : 1);
  const out = (lip?.out ?? 0) * lipped;
  const [side, up, forward] = spot?.deck ?? [0, 0, 0];
  const yaw =
    r.yaw +
    r.spin +
    r.carried * PI +
    pivot +
    (spot?.yaw ?? 0) -
    stand * (rail?.hands ? 1.15 : lip?.hands ? 0 : 1.15) +
    (cross * PI) / 2 +
    twist * reach +
    (stance?.spin ? (now - r.moveAt) * stance.spin : 0) +
    (revert < 1 ? revert * PI : 0);
  return {
    x: r.x + sideways + out * Math.sin(r.yaw),
    y: r.y + Math.abs(tilt + rocking) * 0.35 + (lip?.up ?? 0) * lipped + upside * 0.42 + hop,
    z: r.z + out * Math.cos(r.yaw) - onWall * 0.1,
    yaw,
    pitch: pitch + tilt + rocking + lift * reach,
    air: airborne * 0.65 + (air ? 0 : 0.71 * compress),
    flick: flick * (roll < 0 ? -1 : 1) * (flipped ? 0 : 1),
    liftFeet: liftFeet * (end ? 1.78 : 1),
    gripX: grip[0],
    gripZ: grip[1],
    bank: bank * reach + wallBank,
    roll:
      roll * spin +
      (from?.roll ?? 0) * remaining +
      (spot?.roll ?? 0) +
      PI * dark +
      intro * 2 * PI * (rail?.intro?.[0] ?? 0) +
      lipFlip * 2 * PI * (lip?.flip?.[0] ?? 0) +
      (stance?.roll ?? 0) * settled +
      bank * reach +
      wallBank,
    turn: (turn * spin + (from?.turn ?? 0) * remaining) / 2 + (spot?.turn ?? 0) + lipFlip * PI * (lip?.flip?.[1] ?? 0),
    end: end * spin + (from?.end ?? 0) * remaining + (spot?.end ?? 0) + upended,
    invert: (spot?.somersault ?? 0) + upside * PI * (lip?.invert ?? 0),
    axisTilt: spot?.tilt ?? 0,
    stand,
    hand,
    reach,
    /** The board away from the rider's feet: to the side, up and forward. */
    deck: [side, up + (stance?.up ?? 0) * settled, forward] as [number, number, number],
    /** The rider above and ahead of the board. */
    raised: (stance?.rider ?? 0) * settled,
    ahead: (rail?.forward ?? 0) * settled,
    body: body ? mix(standing, body, 1) : undefined,
    shaped,
    straight: Math.max(shape ? shaped : 0, upended ? settled * 0.6 : 0),
  };
}
