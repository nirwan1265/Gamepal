import { length, narrow, route } from './route';

/** Speeds in metres a second: 23 km/h at the start, rising all the way to 36 km/h. */
export const rules = { id: 'kathmandu-dash-v2', ramp: 180, start: 23 / 3.6, top: 10 };
/** Story beats: the angry monkey chases you off the steps, and claims victory when it catches you. */
export const scenes = { chase: 3, caught: 3.8, startRunning: 1.25 };
export const lanes = (d: number) => (d >= narrow ? [-0.5, 0.5] : [-1, 0, 1]);
export const actions = {
  Pottery: 'Jump',
  Marigolds: 'Jump',
  Oranges: 'Jump',
  Shopper: 'Dodge',
  Porter: 'Dodge',
  Goat: 'Slide',
  Garlands: 'Slide',
} as const;
type Kind = keyof typeof actions;
export type Obstacle = { at: number; kind: Kind; blocked: number };
export type Input = 'Left' | 'Right' | 'Jump' | 'Slide';
export const keys: Record<string, Input> = {
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  ArrowUp: 'Jump',
  ArrowDown: 'Slide',
  KeyA: 'Left',
  KeyD: 'Right',
  KeyW: 'Jump',
  KeyS: 'Slide',
};
export function runner(seed: number) {
  return {
    seed,
    // intro: the monkey is angry · chase: it chases you from the steps · caught: it climbs on and celebrates.
    phase: 'intro' as 'intro' | 'chase' | 'playing' | 'paused' | 'caught' | 'over',
    scene: 0,
    elapsed: 0,
    d: 0,
    dir: 1,
    total: 0,
    // Metres run including the chase, for the running steps.
    stepped: 0,
    lane: 0,
    offset: 0,
    jump: 0,
    slide: 0,
    // Height left over when a jump is cut short by a slide, so the runner drops rather than snapping down.
    drop: 0,
    cleared: 0,
    turns: 0,
    passed: null as Obstacle | null,
    at: 26,
    kind: 'Pottery' as Kind,
    blocked: 0,
  };
}
export type Runner = ReturnType<typeof runner>;
function random(r: Runner) {
  r.seed = (Math.imul(r.seed, 1664525) + 1013904223) >>> 0;
  return r.seed / 4294967296;
}
export const progress = (r: Runner) => Math.max(0, Math.min(1, r.elapsed / rules.ramp));
export const speed = (r: Runner) => rules.start + (rules.top - rules.start) * progress(r);
export const remaining = (r: Runner) => (r.at - r.d) * r.dir;
export function input(r: Runner, key: Input) {
  if (r.phase !== 'playing') return;
  const list = lanes(r.d);
  if (key === 'Left' || key === 'Right')
    r.lane = list[list.indexOf(r.lane) + (key === 'Left' ? -1 : 1)] ?? r.lane;
  else if (key === 'Slide' && r.jump) {
    // Mid-air: drop straight into a slide.
    r.drop = 4 * r.jump * (1 - r.jump);
    r.jump = 0;
    r.slide = 1;
  } else if (key === 'Jump' && r.slide) {
    // Mid-slide: spring straight up.
    r.slide = 0;
    r.jump = 1;
  } else if (!r.slide && !r.jump) {
    if (key === 'Jump') r.jump = 1;
    else r.slide = 1;
  }
}
function schedule(r: Runner) {
  const kinds = Object.keys(actions) as Kind[];
  r.kind =
    r.cleared === 1 ? 'Shopper' : r.cleared === 2 ? 'Goat' : kinds[Math.floor(random(r) * kinds.length)];
  // Keep a minimum reaction time as speed increases. Leave corners and merges clear.
  let d = r.d + r.dir * speed(r) * (4.6 - 1.55 * progress(r) + random(r) * 0.8);
  while (d > 12 && d < length - 12) {
    const a = route(d - 9),
      b = route(d + 9);
    if (Math.abs(d - narrow) > 15 && Math.cos(a.yaw - b.yaw) > 0.87) break;
    d += r.dir * 3;
  }
  r.at = d <= 12 || d >= length - 12 ? r.dir * Infinity : d;
  const list = lanes(d);
  r.blocked = r.cleared === 1 ? r.lane : list[Math.floor(random(r) * list.length)];
}
export function step(r: Runner, dt: number) {
  if (r.phase === 'chase') {
    // Stand frozen as the monkey charges, then sprint off the line.
    r.scene += dt;
    const go = Math.max(0, Math.min(1, (r.scene - scenes.startRunning) / (scenes.chase - scenes.startRunning)));
    r.d += rules.start * go * dt * r.dir;
    r.stepped += rules.start * go * dt;
    if (r.scene >= scenes.chase) {
      r.phase = 'playing';
      r.scene = 0;
    }
    return;
  }
  if (r.phase === 'caught') {
    r.scene += dt;
    if (r.scene >= scenes.caught) r.phase = 'over';
    return;
  }
  if (r.phase !== 'playing') return;
  r.elapsed += dt;
  const travel = speed(r) * dt;
  r.total += travel;
  r.stepped += travel;
  r.d += travel * r.dir;
  if (r.d >= length || r.d <= 0) {
    r.passed = null;
    r.turns++;
    r.d = r.d >= length ? length : 0;
    r.dir *= -1;
    r.offset = r.lane = -r.lane;
    schedule(r);
  }
  if (!lanes(r.d).includes(r.lane)) r.lane = (r.lane < 0 ? -1 : 1) * (r.d >= narrow ? 0.5 : 1);
  r.offset += Math.max(-dt * 6, Math.min(dt * 6, r.lane - r.offset));
  r.jump = Math.max(0, r.jump - dt);
  r.slide = Math.max(0, r.slide - dt);
  r.drop = Math.max(0, r.drop - dt * 7);
  if (remaining(r) <= 0) {
    const action = actions[r.kind];
    const safe =
      action === 'Dodge'
        ? Math.abs(r.offset - r.blocked) > 0.54
        : action === 'Jump'
          ? r.jump > 0.1 && r.jump < 0.94
          : r.slide > 0.05;
    if (!safe) {
      // Trip just in front of what you hit, so you and the monkey stay in view.
      r.phase = 'caught';
      r.scene = 0;
      r.d = r.at - r.dir * 1.7;
      r.jump = r.slide = r.drop = 0;
      return;
    }
    r.passed = { at: r.at, kind: r.kind, blocked: r.blocked };
    r.cleared++;
    schedule(r);
  }
}
