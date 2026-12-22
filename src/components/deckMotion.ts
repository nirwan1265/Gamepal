import type { Move } from '../games/deckPrep';

export type Motion = Move | 'Ready';

// Representative card backs, ordered from the felt up. Time is a fraction of
// one move. All paths end with the same squared pack before the next move.
type Frame = [time: number, x: number, y: number, degrees: number, scale: number];
type Path = Frame[];
const frame = (t: number, x = 0, y = 0, angle = 0, scale = 1): Frame => [t, x, y, angle, scale];
const layers = 12;
const depth = (i: number) => 6 - i;
const rest = (t: number, i: number) => frame(t, 0, depth(i));

export const moves: Record<Move, [milliseconds: number, description: string]> = {
  Riffle: [1750, 'Release the corners in alternating bursts'],
  Faro: [1600, 'Weave the halves one card at a time'],
  Wash: [2100, 'Mix face down across the felt'],
  Pile: [2350, 'Deal into piles and stack them together'],
  Overhand: [1700, 'Drop small packets into the other hand'],
  Hindu: [1650, 'Pull packets off the top lengthwise'],
  Mongean: [1950, 'Alternate above and below the pile'],
  Strip: [1550, 'Strip off small packets in reverse order'],
  Running: [1450, 'Cut several packets in succession'],
  Straight: [1150, 'Move the top half underneath'],
  Triple: [1600, 'Reverse three packets'],
  Charlier: [1350, 'Tip the lower half over the upper half'],
  Revolution: [1450, 'Spin the upper half through a half turn'],
  Scissor: [1350, 'Pivot the halves apart and close'],
};

function weave(i: number, riffle: boolean): Path {
  if (!riffle) {
    // Show the short ends meeting, then let the alternating edges mesh.
    const end = i % 2 ? 1 : -1;
    const stagger = (i % 6) * .018;
    return [rest(0, i), frame(.24, 0, end * 44 + depth(i), 90),
      frame(.36 + stagger, 0, end * 32 + depth(i), 90),
      frame(.62 + stagger, 0, end * 13 + depth(i), 90),
      frame(.84, 0, depth(i), 90), rest(1, i)];
  }
  const side = [-1, 1, 1, -1, -1, 1, -1, 1, -1, -1, 1, 1][i];
  const y = depth(i);
  const release = .3 + i * .028;
  const open = (t: number) => frame(t, side * 68, y * .55 - 10, riffle ? side * 14 : 0, 1.04);
  const woven = (t: number) => frame(t, side * 18, y + 5, riffle ? side * 4 : 0);
  return [rest(0, i), open(.23), open(release), woven(release + .105), woven(.75),
    frame(.86, side * 5, y - (riffle ? 8 : 0), 0, riffle ? 1.06 : 1), rest(.95, i)];
}

function wash(i: number): Path {
  const side = i % 2 ? 1 : -1;
  const angle = Math.floor(i / 2) * Math.PI / 3;
  const sweep = (t: number, phase: number, reach: number) =>
    frame(t, side * (45 + 62 * Math.cos(angle + phase)) * reach,
      30 * Math.sin(angle + phase) * reach, side * (i * 5 + phase * 11) * reach);
  return [rest(0, i), sweep(.21, 0, 1), sweep(.35, 1.5, 1), sweep(.49, 3, 1),
    sweep(.63, 4.5, 1), sweep(.75, 6, .75), rest(.88 + .008 * i, i)];
}

function pile(i: number): Path {
  const column = i % 4;
  const x = (column - 1.5) * 71;
  const deal = .1 + i * .042;
  const pick = .65 + (3 - column) * .062;
  const landed = (at: number) => frame(at, x, 27 - Math.floor(i / 4));
  return [rest(0, i), frame(.09, 0, -35), frame(deal, 0, -35),
    frame(deal + .045, x * .65, -19, x * .09, 1.07), landed(deal + .09),
    landed(pick), frame(pick + .055, x * .55, -5, -x * .04, 1.05), rest(pick + .115, i)];
}

function transfer(i: number, move: 'Overhand' | 'Hindu' | 'Running' | 'Strip' | 'Mongean'): Path {
  const perPacket = { Overhand: 2, Hindu: 3, Running: 4, Strip: 2, Mongean: 1 }[move];
  // Give alternate Mongean cards a lower drawing layer so they slide underneath.
  const order = move === 'Mongean' ? (i < 6 ? 10 - i * 2 : (i - 6) * 2 + 1) : i;
  const packet = Math.floor(order / perPacket);
  const start = .17 + packet * .52 / (layers / perPacket - 1);
  const length = perPacket === 1 ? .105 : .14;
  const [x, y, angle] = { Overhand: [48, -22, 21], Hindu: [-41, -33, -18],
    Strip: [-69, -2, 0], Running: [67, -5, 0], Mongean: [55, -6, 5] }[move];
  const from = (t: number) => frame(t, x, y + depth(i), angle);
  const to = (t: number) => frame(t, -x, -y * .8 + depth(i));
  const under = move === 'Mongean' && i < 6;
  return [rest(0, i), from(.14), from(start),
    frame(start + length * .5, 0, under ? 18 : -22, -angle * .4, under ? .98 : 1.09),
    to(start + length), to(.85), rest(.97, i)];
}

function cut(i: number, move: 'Straight' | 'Scissor' | 'Charlier' | 'Revolution' | 'Triple'): Path {
  const offset = 3 - (i % 6);
  if (move === 'Triple') {
    const y = 2 - i % 4;
    if (i < 4) return [rest(0, i + 8), frame(.26, -94, y, -4), frame(.53, -94, y, -4), rest(.69, i)];
    if (i < 8) return [rest(0, i), rest(.21, i), frame(.43, 0, y, 0), frame(.53, 0, y, 0),
      frame(.68, 0, y - 23, -4, 1.08), rest(.81, i)];
    return [rest(0, i - 8), rest(.16, i - 8), frame(.41, 94, y, 4), frame(.74, 94, y, 4),
      frame(.84, 51, y - 17, 6, 1.07), rest(.96, i)];
  }
  if (move === 'Straight') {
    return i < 6 ? [rest(0, i + 6), frame(.3, -88, offset, 0), frame(.69, -88, offset, 0), rest(.94, i)]
      : [rest(0, i - 6), rest(.36, i - 6), frame(.55, 0, offset - 32, 0, 1.12), rest(.98, i)];
  }
  if (move === 'Charlier') {
    return i < 6 ? [rest(0, i + 6), frame(.34, -14, offset + 26, 32),
      frame(.56, -32, offset + 3, 87), frame(.78, -12, offset - 23, 125), frame(.98, 0, depth(i), 180)]
      : [rest(0, i - 6), frame(.35, 13, offset - 20, 18), frame(.65, 22, offset + 12, 36), rest(.96, i)];
  }
  const spin = move === 'Revolution';
  const scissor = move === 'Scissor';
  if (i < 6) return [rest(0, i + 6), frame(.29, -55, offset - 11, scissor ? -46 : spin ? 65 : -6, 1.06),
    frame(.52, -61, offset + 9, spin ? 154 : scissor ? -52 : 0),
    frame(.8, 0, depth(i), spin ? 180 : 0)];
  return [rest(0, i - 6), frame(.34, 54, offset + 8, scissor ? 42 : 0),
    frame(.63, 54, offset - 21, scissor ? 35 : 5, 1.1), rest(.94, i)];
}

// A packet changes drawing order while it is clear of the other cards.
// Use two fixed layers so the entire move can run on the native driver.
export function frontUntil(move: Motion, i: number) {
  switch (move) {
    case 'Straight': case 'Revolution': case 'Charlier': case 'Scissor': return i < 6 ? .41 : 0;
    case 'Triple': return i < 8 ? .46 : 0;
    default: return 0;
  }
}

export function tracks(move: Motion): Path[] {
  return Array.from({ length: layers }, (_, i): Path => {
    switch (move) {
      case 'Ready': return [rest(0, i), rest(1, i)];
      case 'Riffle': case 'Faro': return weave(i, move === 'Riffle');
      case 'Wash': return wash(i);
      case 'Pile': return pile(i);
      case 'Hindu': case 'Overhand': case 'Running': case 'Strip': case 'Mongean': return transfer(i, move);
      default: return cut(i, move);
    }
  });
}

// Sample a smooth curve per axis. Stop at reversals and holds, but carry
// momentum through intermediate waypoints. This works on the native driver.
export function smooth(path: Path) {
  const samples: number[][] = [];
  for (let j = 0; j < path.length - 1; j++) {
    const a = path[j], b = path[j + 1];
    const slope = (k: number, axis: number) =>
      (path[k + 1][axis] - path[k][axis]) / (path[k + 1][0] - path[k][0]);
    function tangent(k: number, axis: number) {
      if (!k || k === path.length - 1) return 0;
      const l = slope(k - 1, axis), r = slope(k, axis);
      return l * r <= 0 ? 0 : 2 * l * r / (l + r);
    }
    const dt = b[0] - a[0];
    const steps = Math.ceil(dt * 28);
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      samples.push(a.map((v, axis) => axis === 0 ? v + dt * t :
        v + (b[axis] - v) * t * t * (3 - 2 * t) +
        dt * t * (1 - t) * ((1 - t) * tangent(j, axis) - t * tangent(j + 1, axis))));
    }
  }
  samples.push(path[path.length - 1]);
  return samples;
}
