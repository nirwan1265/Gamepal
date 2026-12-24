// Gamepal arcade preset. z runs from the red end (-1) to the blue end (+1).
export const rules = {
  id: 'gamepal-table-tennis-v2',
  points: 5,
  step: 1 / 120,
  reach: 0.45,
  buffer: 0.65,
  net: 0.113,
} as const;
export type Shot = 'Drive' | 'Smash' | 'Left' | 'Right';
type Side = 0 | 1;
type Phase = 'ready' | 'flight' | 'point' | 'over';
const clamp = (x: number, n = 1) => Math.min(n, Math.max(-n, x));
const near = (side: Side) => (side ? -1 : 1);
const other = (side: Side): Side => (side ? 0 : 1);
type Bat = { x: number; stroke: 'Forehand' | 'Backhand'; swing: number; shot: Shot };
const bat = (): Bat => ({ x: 0, stroke: 'Forehand', swing: 0, shot: 'Drive' });
export function start(seed = 1) {
  return {
    seed,
    phase: 'ready' as Phase,
    elapsed: 0,
    server: 0 as Side,
    hitter: 0 as Side,
    score: [0, 0],
    point: null as Side | null,
    reason: '',
    rally: 0,
    best: 0,
    bounces: 0,
    players: [bat(), bat()],
    aimZ: 0,
    queued: null as Shot | null,
    buffer: 0,
    // Each shot is sampled continuously from the hitting plane to its first table contact, then rebound.
    shot: 'Drive' as Shot,
    serve: false,
    from: 0,
    to: 0,
    curve: 0,
    depth: 0.6,
    duration: 1,
    delay: 0,
    error: 0,
    ball: { x: 0, y: 0.28, z: 1 },
    impact: { x: 0, z: 0, age: 1 },
  };
}
export type Match = ReturnType<typeof start>;
function rand(g: Match) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}
// A serve bounces on the server's half too. Arcs share exact endpoints.
export function sample(g: Match, t: number) {
  const u = t / g.duration;
  const b = (1 + g.depth) / 2;
  const spin = g.curve;
  const x = g.from + (g.to - g.from) * u + spin * (4 * u * (1 - u) - Math.max(0, u - b) * 1.6);
  const z = near(g.hitter) * (1 - 2 * u);
  const arc = (start: number, end: number, h: number, v: number) =>
    start * (1 - v) + end * v + 4 * h * v * (1 - v);
  const pace = g.shot === 'Smash' ? 0.145 : g.shot === 'Drive' ? 0.242 : 0.288;
  let y;
  if (u > b) y = arc(0, 0.254, 0.041, (u - b) / (1 - b));
  else if (!g.serve) y = arc(0.255, 0, pace, u / b);
  else if (u < 0.205) y = arc(0.28, 0, 0.025, u / 0.205);
  else y = arc(0, 0, 0.276, (u - 0.205) / (b - 0.205));
  return { x, z, y: Math.max(0.018, y) };
}
export function landing(g: Match) {
  return sample(g, (g.duration * (1 + g.depth)) / 2);
}
export function aimDepth(g: Match) {
  return 0.605 + g.aimZ * 0.155;
}
export function travel(g: Match) {
  return g.elapsed / g.duration;
}
function launch(g: Match, id: Side, shot: Shot, serve = false) {
  const p = g.players[id];
  const from = serve ? p.x : g.ball.x;
  const spin = shot === 'Left' ? -1 : shot === 'Right' ? 1 : 0;
  const error = serve ? 0 : clamp((travel(g) - 1) * 8);
  const aim = id === 0 ? p.x * 0.68 + spin * 0.36 : (rand(g) - 0.5) * 1.47;
  const smash = shot === 'Smash';
  g.shot = shot;
  g.hitter = id;
  g.serve = serve;
  g.from = from;
  g.curve = -spin * 0.206;
  g.to = clamp(aim, 0.86) + error * (smash ? 0.43 : 0.16);
  g.depth = id === 0 ? aimDepth(g) : serve ? 0.55 : 0.55 + rand(g) * 0.15;
  g.duration = Math.max(0.74, (serve ? 1.36 : smash ? 0.92 : spin ? 1.2 : 1.12) - g.rally * 0.013);
  g.phase = 'flight';
  g.elapsed = 0;
  g.queued = null;
  g.buffer = 0;
  g.rally++;
  g.best = Math.max(g.rally, g.best);
  p.swing = 0.36;
  p.shot = shot;
  p.stroke = from * near(id) < 0 ? 'Backhand' : 'Forehand';
  g.ball = sample(g, 0);
  // Reaction time and misreads are deterministic. Wide changes of direction can beat the opponent.
  const pressure = Math.min(0.27, g.rally * 0.027);
  g.delay = 0.19 + rand(g) * 0.27 + (smash ? 0.17 : 0) + pressure * 0.57;
  // Late reads grow under pressure. Serving remains easier to return.
  const spread = serve ? 0.19 : 0.31 + pressure + (smash ? 0.16 : 0);
  g.error = (2 * rand(g) - 1) * spread + spin * (serve ? -0.07 : -0.18);
}
export function press(g: Match, shot: Shot) {
  if (g.phase === 'ready' && !g.server) launch(g, 0, shot, true);
  else if (g.phase === 'flight' && g.hitter === 1) {
    g.queued = shot;
    g.buffer = rules.buffer;
  }
}
function award(g: Match, side: Side, reason: string) {
  g.point = side;
  g.score[side]++;
  g.reason = reason;
  g.phase = g.score[side] >= rules.points ? 'over' : 'point';
  g.elapsed = 0;
  g.server = (Math.floor((g.score[0] + g.score[1]) / 2) % 2) as Side;
}
export function step(g: Match, move = 0, depth = 0) {
  const dt = rules.step;
  if (g.phase === 'over') return;
  g.elapsed += dt;
  g.impact.age += dt;
  for (const p of g.players) p.swing = Math.max(0, p.swing - dt);
  if (g.phase === 'point') {
    if (g.elapsed > 1.24) {
      g.phase = 'ready';
      g.point = null;
      g.reason = '';
      g.elapsed = 0;
      g.rally = 0;
      g.queued = null;
      g.players = [bat(), bat()];
      g.aimZ = 0;
      g.ball = { x: 0, z: near(g.server), y: 0.28 };
    }
    return;
  }
  const [player, cpu] = g.players;
  // Footwork assistance yields immediately to deliberate steering.
  const tracking = !move && g.phase === 'flight' && g.hitter === 1;
  const stride = tracking ? clamp(g.to - player.x, dt * 1.25) : clamp(move) * dt * 2.76;
  player.x = clamp(player.x + stride, 1.1);
  if (!player.swing) player.stroke = player.x < 0 ? 'Backhand' : 'Forehand';
  g.aimZ = clamp(g.aimZ + clamp(depth) * dt * 3);
  if (g.phase === 'ready') {
    g.ball.x = g.players[g.server].x;
    if (g.server && g.elapsed > 0.96) launch(g, 1, rand(g) < 0.5 ? 'Right' : 'Left', true);
    return;
  }
  const u = travel(g),
    previous = u - dt / g.duration,
    b = (1 + g.depth) / 2;
  const receiver = other(g.hitter);
  const at = g.players[receiver];
  g.ball = sample(g, g.elapsed);
  if (u >= 0.5 && previous < 0.5 && g.ball.y < rules.net) return award(g, receiver, 'Net');
  if ((g.serve && previous < 0.205 && u >= 0.205) || (previous < b && u >= b)) {
    const contact = sample(g, g.duration * (u < b ? 0.205 : b));
    if (Math.abs(contact.x) > 1) return award(g, receiver, 'Wide');
    g.bounces++;
    g.impact = { x: contact.x, z: contact.z, age: 0 };
  }
  if (receiver === 1 && g.elapsed > g.delay) {
    cpu.x = clamp(cpu.x + clamp(g.to + g.error - cpu.x, dt * 1.82), 1.11);
    cpu.stroke = cpu.x > 0 ? 'Backhand' : 'Forehand';
  } else if (!receiver) cpu.x += clamp(-cpu.x, dt * 0.48);
  g.buffer = Math.max(0, g.buffer - dt);
  if (!g.buffer) g.queued = null;
  // Wait until after the bounce even for a buffered swing.
  const ready = receiver === 1 ? previous < 1 && u >= 1 : !!g.queued && u >= (g.queued === 'Drive' ? 0.94 : 0.99);
  const reach = receiver === 1 ? (g.shot === 'Smash' ? 0.31 : 0.372) : rules.reach;
  if (ready && Math.abs(at.x - g.ball.x) <= reach) {
    const shot = receiver ? (['Left', 'Right', 'Drive', 'Smash'] as const)[Math.floor(rand(g) * 4)] : g.queued!;
    launch(g, receiver, shot);
  } else if (u > 1.102) award(g, g.hitter, 'Missed return');
}
