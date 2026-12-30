import { fallenPose, jumpPose, mix, runPose, setPose, slidePose } from '../character/moves';
import { dashProp } from './dashProps';
import { type Runner,lanes,actions,scenes } from '../games/run/engine';
import { route,length as dashLength } from '../games/run/route';
import { ground } from './hill';
import type { Part,Player,Scene } from './scene';

const ease = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

/** Turns of the step cycle per metre: longer steps than running about town, so fast legs stay readable. */
const stepTurn = (2 * Math.PI) / 3.1;

/** Kathmandu Dash: lane dividers, the next and last obstacle, the runner and the angry monkey. */
export function dashRenderer({ gl, u, draw, upload, cast: { locals, player }, kit: { monkey } }: Scene) {
  const props = new Map<string, Part>();
  return (p: Player, y: number, time: number) => {
    const r = p.race!;
    const prop = (kind: Runner['kind'] | 'stripe' | 'pole' | 'dust') => {
      if (!props.has(kind)) props.set(kind, upload(dashProp(kind)));
      return props.get(kind)!;
    };
    // Paint the dividers in road coordinates so they stay fixed while running.
    for (let k = -1; k < 12; k++) {
      const d = Math.floor(r.d / 2.6) * 2.6 + k * 2.6 * r.dir;
      if (d < 0 || d > dashLength) continue;
      for (const side of lanes(d).length === 2 ? [0] : [-.5, .5]) {
        const q = route(d, r.dir, side);
        draw(prop('stripe'), q.x, ground(q.z, q.x) + .055, q.z, 1, q.yaw);
      }
    }
    for (const obstacle of [r.passed, r]) {
      if (!obstacle) continue;
      const {at,blocked,kind} = obstacle;
      const ahead = (at - r.d) * r.dir;
      if (ahead < -3 || ahead > 45) continue;
      const q = route(at, r.dir, blocked);
      const h = ground(q.z, q.x) + .025;
      if (actions[kind] === 'Dodge') {
        draw(locals[1], q.x, h, q.z, .36, q.yaw + Math.PI);
        if (kind === 'Porter')
          draw(prop(kind), q.x, h + .68, q.z, .84, q.yaw);
      } else if (actions[kind] === 'Jump') {
        for (const lane of lanes(at)) {
          const spot = route(at, r.dir, lane);
          draw(prop(kind), spot.x, h, spot.z, 1, spot.yaw);
        }
      } else {
        const mid = route(at, r.dir);
        const edge = route(at, r.dir, lanes(at)[0]);
        const span = Math.hypot(mid.x-edge.x, mid.z-edge.z) + .43;
        draw(prop('pole'), mid.x, h + 1.05, mid.z, span, mid.yaw);
        draw(prop(kind), mid.x, h, mid.z, 1, mid.yaw);
        gl.uniform4f(u.motion, 1, 0, 0, 0);
        for (const sign of [-1,1]) {
          draw(locals[sign+1],mid.x + sign*span*Math.cos(mid.yaw),h,
            mid.z - sign*span*Math.sin(mid.yaw),.35,mid.yaw - sign*Math.PI/2);
        }
        gl.uniform4f(u.motion, 0, 0, 0, 0);
      }
    }
    const caught = r.phase === 'caught' || r.phase === 'over';
    const s = r.scene;
    // Caught: knocked onto your back. Chasing: frozen, looking back at the monkey, then away you go.
    const slide = caught ? 0 : Math.min(ease(5 * r.slide), ease(9 * (1 - r.slide)));
    const fall = caught ? Math.min(1, s * 3) : 0;
    const lift = caught ? 0 : Math.max(4*r.jump*(1-r.jump), r.drop);
    const lookBack = r.phase === 'chase' ? 1 - ease((s - scenes.startRunning + 0.35) / 0.35) : 0;
    const waiting = r.phase === 'chase' && s < scenes.startRunning;
    let body = runPose(r.stepped * stepTurn);
    if (r.jump) body = mix(body, jumpPose(1 - r.jump), Math.min(1, lift * 2.4));
    if (slide) body = mix(body, slidePose(time * 34), slide);
    if (caught) body = mix(body, fallenPose, fall);
    if (!waiting) setPose(gl, u, body, r.phase === 'chase' ? ease((s - scenes.startRunning) * 4) : 1);
    draw(player, p.x, y + 0.02 + lift * 1.19 - 0.2 * fall, p.z, 0.36, p.yaw + Math.PI * lookBack);
    setPose(gl, u);
    // Dust kicked up behind the slide.
    if (slide > 0.4)
      for (let k = 0; k < 12; k++) {
        const age = (time * 2.6 + k / 12) % 1;
        const puff = route(r.d + r.dir * (0.3 - age * 1.1), r.dir, r.offset + 0.26 * Math.sin(k * 2.4) * (0.6 + age));
        draw(prop('dust'), puff.x, ground(puff.z, puff.x) + 0.04 + age * 0.16, puff.z, slide * 0.075 * Math.sin(Math.PI * age), k);
      }

    // The monkey: charging from the steps, bounding behind you, then the victory climb.
    const bound = Math.abs(Math.sin(time * 10)) * 0.26;
    let at = r.d - r.dir * 1.8,
      lane = r.offset + (r.offset >= 0 ? -0.6 : 0.6),
      up = bound,
      turn = 0,
      roll = 0,
      size = 0.95;
    if (r.phase === 'chase') {
      // Bounding down the last steps and across the forecourt.
      at = r.d - r.dir * (15 - 13 * ease(s / (scenes.chase - 0.7)));
      // Keep to the camera's side of the road so you can see it coming past your shoulder.
      lane = 1.15 - 0.7 * ease(s / scenes.chase);
      size = 1.5 - 0.5 * ease(s / scenes.chase);
    } else if (r.phase === 'playing' || r.phase === 'paused') {
      // Out of sight while you run: it only shows up again when you slip.
      return;
    } else if (caught) {
      const chest = 0.3;
      if (s < 0.6) {
        at = r.d - r.dir * 7 * (1 - s / 0.6);
        lane = r.offset + (1 - s / 0.6) * (r.offset >= 0 ? -0.6 : 0.6);
      } else {
        // Lying back, your chest is a little behind your feet.
        at = r.d - r.dir * 0.42;
        lane = r.offset;
        if (s < 1.1) {
          const t = (s - 0.6) / 0.5;
          up = chest * t + 0.45 * Math.sin(Math.PI * t);
        } else if (s < 2.05) {
          // A full flip off your chest.
          const t = (s - 1.1) / 0.95;
          up = chest + 1.25 * Math.sin(Math.PI * t);
          roll = Math.PI * 2 * ease(t);
        } else {
          // Victory: bounce on your chest, facing the camera, puffed up.
          up = chest + Math.abs(Math.sin(time * 8)) * 0.16;
          turn = (actions[r.kind] === 'Dodge' && r.blocked > r.offset ? 1 : -1) * Math.PI * 0.35 + 0.35 * Math.sin(time * 5);
          size = 0.95 * (1 + 0.07 * Math.abs(Math.sin(time * 8)));
        }
      }
    }
    const q = route(at, r.dir, lane);
    gl.uniform1f(u.surface, -6);
    gl.uniform4f(u.motion, 0, 0, 0, roll);
    draw(monkey, q.x, ground(q.z, q.x) + 0.02 + up, q.z, size, q.yaw + turn);
    gl.uniform4f(u.motion, 0, 0, 0, 0);
    gl.uniform1f(u.surface, 0);
  };
}

/** The Dash camera: behind the runner, swinging round for the chase off the steps and the monkey's victory. */
export function dashCamera(race: Runner) {
  const pos = route(race.d, race.dir, race.offset);
  const back = route(race.d - race.dir * 3.55, race.dir);
  const ahead = route(race.d + race.dir * 3, race.dir);
  const cam = { x: back.x, z: back.z, y: ground(pos.z, pos.x) + 2.65,
    angle: Math.atan2(back.x - ahead.x, back.z - ahead.z), tilt: 0.33 };
  // Story cameras: look back at the monkey charging down the steps, and face you when it wins.
  const story =
    race.phase === 'chase'
      ? 1 - Math.max(0, Math.min(1, (race.scene - scenes.startRunning - 0.15) / 0.75))
      : race.phase === 'caught' || race.phase === 'over'
        ? Math.max(0, Math.min(1, race.scene / 0.5))
        : 0;
  if (story > 0) {
    const chase = race.phase === 'chase';
    // The catch is filmed from the side away from what you hit, a little ahead of you.
    const side = actions[race.kind] === 'Dodge' && race.blocked > race.offset ? -1 : 1;
    const eye = chase
      ? route(race.d + race.dir * 3.4, race.dir, race.offset + 0.5)
      : route(race.d + race.dir * 1.3, race.dir, race.offset + side * 2.1);
    const k = story * story * (3 - 2 * story);
    const turn = Math.atan2(eye.x - pos.x, eye.z - pos.z) - cam.angle;
    Object.assign(cam, {
      x: cam.x + (eye.x - cam.x) * k,
      z: cam.z + (eye.z - cam.z) * k,
      y: cam.y + (ground(eye.z, eye.x) + (chase ? 2.3 : 1.7) - cam.y) * k,
      angle: cam.angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * k,
      tilt: cam.tilt + ((chase ? 0.16 : 0.3) - cam.tilt) * k,
    });
  }
  return cam;
}
