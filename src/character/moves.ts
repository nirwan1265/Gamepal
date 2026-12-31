// Every full-body move, for every world: running, the baseball slide, jumping, emotes, and
// dances when we add them. A move is just joint angles over time. The shared shader
// (lounge/worldVertex.ts) bends the body to match, so a new move needs no shader code.
//
// To add a dance: write a function of time that returns pose({ ... }), add it to `emotes`
// below, and put its name in basicEmotes (world/useWorld.tsx).
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';

/** Angles in degrees; pairs are [left, right]. Everything left out is 0: standing straight. */
type Joints = {
  thigh?: [number, number]; // forward +, back -
  knee?: [number, number]; // bent: heel toward the bottom
  arm?: [number, number]; // forward +, back -
  elbow?: [number, number]; // bent: hand toward the shoulder
  legOut?: [number, number]; // away from the body, sideways
  armOut?: [number, number];
  toes?: [number, number]; // up +, pointed -
  lean?: number; // chest forward +, back -
  twist?: number; // left shoulder forward +
  roll?: number; // whole body onto its left side +, right side -
  head?: number; // chin down +, up -
  drop?: number; // lower the hips, in body units (a leg is 1.65 long)
};
/** A pose packed for the shader: five groups of four numbers. */
export type Pose = number[];
const rad = Math.PI / 180;
const none: [number, number] = [0, 0];
export function pose(j: Joints): Pose {
  const { thigh = none, knee = none, arm = none, elbow = none, legOut = none, armOut = none, toes = none } = j;
  const angles = [...thigh, ...knee, ...arm, ...elbow, ...legOut, ...armOut, j.lean ?? 0, j.twist ?? 0, j.roll ?? 0, 0, ...toes, j.head ?? 0];
  return [...angles.map((a) => a * rad), j.drop ?? 0];
}
export const mix = (a: Pose, b: Pose, t: number): Pose => a.map((v, i) => v + (b[i] - v) * t);

// ---------------------------------------------------------------------------
// Running, from the owner's six-frame drawing. One leg and one arm over a full cycle; the
// other side does the same half a cycle later.
//           heel lands, under you, push off, kick back, knee through, reach
const run = {
  thigh: [34, 8, -26, -24, 14, 50],
  knee: [14, 22, 16, 80, 108, 72],
  toes: [14, 0, -26, -34, -12, 6],
  arm: [-56, -34, 6, 36, 22, -20],
  elbow: [78, 88, 96, 102, 98, 86],
};
/** A smooth curve through frames that repeat; c is 0..1 round the cycle. */
function loop(frames: number[], c: number) {
  const n = frames.length,
    at = (((c % 1) + 1) % 1) * n,
    i = Math.floor(at),
    t = at - i;
  const [a, b, d, e] = [-1, 0, 1, 2].map((k) => frames[(i + k + n) % n]);
  return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
}
/** How high the lowest part of either shoe is, so that the hips can drop to put it on the ground. */
function soleHeight(thigh: number[], knee: number[], toes: number[]) {
  let low = Infinity;
  for (const s of [0, 1]) {
    const hip = thigh[s] * rad,
      shin = hip - knee[s] * rad,
      foot = shin + toes[s] * rad;
    for (const tip of [-0.258, 0.496])
      low = Math.min(low, 1.65 - 0.7 * Math.cos(hip) - 0.71 * Math.cos(shin) - 0.214 * Math.cos(foot) + tip * Math.sin(foot));
  }
  return low - 0.026;
}
/** `phase` is the same clock as walking: a full turn is one step with each foot. */
export function runPose(phase: number): Pose {
  const c = phase / (2 * Math.PI) - 0.25;
  const both = (f: number[]): [number, number] => [loop(f, c), loop(f, c + 0.5)];
  const thigh = both(run.thigh),
    knee = both(run.knee),
    toes = both(run.toes);
  // Both feet leave the ground between pushing off and the other heel landing.
  const air = (((c * 2) % 1) + 1) % 1;
  const hop = air > 0.62 ? 0.24 * Math.sin(((air - 0.62) / 0.38) * Math.PI) : 0;
  return pose({
    thigh,
    knee,
    toes,
    arm: both(run.arm),
    elbow: both(run.elbow),
    armOut: [9, 9],
    lean: 13,
    head: -8,
    twist: -11 * Math.cos(2 * Math.PI * c),
    drop: soleHeight(thigh, knee, toes) - hop,
  });
}

// ---------------------------------------------------------------------------
// Kathmandu Dash.
/** A baseball slide, feet first: down on the right hip, left leg out in front, right leg
 * folded under it, leaning back on one hand with the other in the air. */
const slide = pose({
  thigh: [80, 66],
  knee: [6, 104],
  toes: [24, -20],
  lean: -44,
  head: 34,
  roll: -58,
  arm: [60, -34],
  elbow: [30, 24],
  armOut: [58, 26],
  twist: 14,
  drop: 1.12,
});
/** `shake` runs with the ground going by, for a little judder. */
export const slidePose = (shake: number): Pose =>
  mix(slide, pose({ thigh: [84, 70], knee: [2, 98], lean: -48, head: 36, roll: -61, arm: [74, -34], elbow: [20, 24], armOut: [64, 26], drop: 1.13, toes: [30, -20], twist: 14 }), 0.5 + 0.5 * Math.sin(shake));
/** Over a pot: left knee up and through, right leg trailing. t is 0..1 through the jump. */
export const jumpPose = (t: number): Pose =>
  pose({
    thigh: [98 - 40 * t, -30 + 70 * t],
    knee: [82 - 52 * t, 84],
    toes: [8, -24],
    arm: [-40, 64],
    elbow: [70, 80],
    armOut: [30, 24],
    lean: 14,
    head: -6,
  });
/** Flat on your back after a trip. */
export const fallenPose = pose({ thigh: [84, 84], lean: -60, drop: 1.19, armOut: [14, 14] });

// ---------------------------------------------------------------------------
/** A traffic police officer: one hand held up to stop a road, the other sweeping the next
 * one through, then the other way round. */
export function directTraffic(t: number): Pose {
  const side = Math.floor(t / 5) % 2,
    settle = Math.min(1, (t % 5) / 0.5),
    sweep = 45 + 40 * Math.sin(t * 3.2);
  const signal = (left: boolean) =>
    pose(left ? { armOut: [88, 0], arm: [0, 82], elbow: [0, sweep] } : { armOut: [0, 88], arm: [82, 0], elbow: [sweep, 0] });
  return mix(signal(side === 1), signal(side === 0), settle);
}

// ---------------------------------------------------------------------------
// Emotes. `palms` (hands together) and `salute` are hand positions built into the shader.
type Emote = { pose?: Pose; palms?: number; salute?: number };
const wave = (t: number): Emote => ({ pose: pose({ armOut: [136 + 24 * Math.sin(t * 10), 0] }) });
export const emotes: Record<string, (t: number) => Emote> = {
  Namaste: () => ({ palms: 1 }),
  Wave: wave,
  'Group selfie': wave,
  Salute: () => ({ salute: 1 }),
  Clap: (t) => ({ palms: 0.76 + 0.24 * Math.sin(t * 7) }),
  Laugh: (t) => ({ pose: pose({ lean: 5 + 5 * Math.sin(t * 14), head: -8, roll: 3 * Math.sin(t * 7) }) }),
  Dance: (t) => {
    const beat = Math.sin(t * 8);
    const up = 74 + 44 * beat;
    return {
      pose: pose({
        armOut: [up, up],
        elbow: [20, 20],
        thigh: [22 * beat, -22 * beat],
        knee: [16 + 22 * Math.max(0, beat), 16 + 22 * Math.max(0, -beat)],
        roll: 6 * beat,
        drop: 0.06,
      }),
    };
  },
};

// ---------------------------------------------------------------------------
// Using moves in a world.
/** What a world keeps for someone who walks and runs. `run` eases between 0 and 1. */
export type Steps = { stride: number; phase?: number; run?: number };
const walkTurn = 3.65, // radians of the step cycle per metre
  runTurn = (2 * Math.PI) / 2.7;
/** Above this speed in metres a second, walking turns into running. */
export const runFrom = 5;
/** Call every frame with the distance just covered on foot. Walks or runs to suit the speed. */
export function gait(p: Steps, moved: number, dt: number) {
  const running = dt > 0 && moved / dt > runFrom;
  p.run = Math.max(0, Math.min(1, (p.run ?? 0) + (running ? dt : -dt) * 7));
  p.phase = (p.phase ?? 0) + moved * (walkTurn + (runTurn - walkTurn) * p.run);
  p.stride = moved ? 0.83 * Math.sin(p.phase) : 0;
}

type Uniforms = Record<string, ReturnType<GL['getUniformLocation']>>;
const still = new Float32Array(20);
/** Bend the next body drawn into a pose; `amount` blends it with plain walking. No pose clears it. */
export function setPose(gl: GL, u: Uniforms, p?: Pose, amount = 1) {
  if (!u.body) return;
  if (!p || amount <= 0) {
    gl.uniform4fv(u.body, still);
    return;
  }
  const data = new Float32Array(p);
  data[15] = amount;
  gl.uniform4fv(u.body, data);
}
/** Draw someone running or doing an emote: set up, draw, and tidy up after. */
export function withMoves(gl: GL, u: Uniforms, p: Steps & { emote?: string }, time: number, draw: () => void) {
  const e = p.emote ? emotes[p.emote]?.(time) : undefined;
  if (e) {
    setPose(gl, u, e.pose);
    gl.uniform4f(u.motion, e.palms ?? 0, 0, e.salute ?? 0, 0);
  } else if (p.run) setPose(gl, u, runPose(p.phase ?? 0), p.run);
  draw();
  if (e) gl.uniform4f(u.motion, 0, 0, 0, 0);
  if (e || p.run) setPose(gl, u);
}
