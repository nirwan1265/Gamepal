import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { playerPose } from '../../games/volleyball/presentation';
import { divePose } from '../../games/volleyball/dive';
import { vertex, fragment, program, athlete, spriteVertex, spriteBatch } from '../sports/athletes';
import { volleyballCast, victoryPose } from '../../character/tableCast';
import { type Look } from '../../character/catalog';
import {
  availableSpike,
  court,
  ghostHidden,
  contactHeight,
  timeTo,
  intercept,
  interceptZ,
  setLanding,
  shadowPosition,
  sample,
  servePath,
  spikePath,
  spikeTarget,
  type Match,
} from '../../games/volleyball/engine';

export type Layout = {
  width: number;
  height: number;
  ground: number;
  unit: number;
  front: number;
  back: number;
};
const spriteFragment = `
precision mediump float;
varying vec2 coord;
varying vec4 color;
void main(){
  float r=length(coord);
  if(r>1.)discard;
  if(color.a<0.){
    // Three pairs of swept panels. Spin the pattern under a fixed stadium light.
    vec3 n=vec3(coord,sqrt(max(0.,1.-r*r)));
    float a=atan(coord.y,coord.x)+color.g+.99*r;
    float u=fract(a*.477465+.5);
    vec3 c=mix(vec3(.045,.28,.88),vec3(1.,.73,.025),step(.37,u));
    if(u>.87)c=vec3(1.,.95,.72);
    float seam=min(min(u,1.-u),min(abs(u-.37),abs(u-.87)))*r;
    c*=.72+.28*smoothstep(0.,.022,seam);
    if(color.r>0.) c=mix(c,vec3(1.,.36,.03),.72)+vec3(.42,.24,.01)*(1.-r);
    float light=max(0.,dot(n,normalize(vec3(-.55,.78,.87))));
    gl_FragColor=vec4(c*(.57+.6*light)+.37*pow(light,18.),-color.a);
  }else gl_FragColor=color;
}`;

export function createScene(gl: GL, look: Look, size: Match['size']) {
  const people = program(gl, vertex, fragment),
    sprites = program(gl, spriteVertex, spriteFragment);
  const perspective = people.loc('perspective'),
    place = people.loc('place'),
    landing = people.loc('landing'),
    pose = people.loc('pose'),
    gait = people.loc('gait'),
    technique = people.loc('technique'),
    handHeat = people.loc('handHeat'),
    arms = people.loc('arms');
  const limbs = [
    people.attr('aPos', 3, 11, 0),
    people.attr('aN', 3, 11, 3),
    people.attr('aColor', 4, 11, 6),
    people.attr('part', 1, 11, 10),
  ];
  const roster = Array.from({length:size*2}, (_, i) => i ? volleyballCast(i,size).look : look);
  const models = roster.map((member, i) => i === 0
    ? athlete(gl, { ...look, outfit: 'Jersey', height: 170, fabric: '#136afa', trim: '#ffde36' })
    : athlete(gl, member, false, undefined, i < size ? '#136afa' : '#ed294e'));
  const { disk, flush, batch } = spriteBatch(gl, sprites);
  // Layer rising tongues and embers around a shaking palm.
  function flames(x: number, y: number, time: number, scale: number) {
    disk(x, y, scale * 0.26, scale * 0.23, 1, 0.21, 0.02, 0.29);
    for (let k = -1; k <= 1; k++) {
      const t = time * 24 + k * 2.7;
      const h = scale * (0.19 - 0.05 * Math.abs(k) + 0.045 * Math.sin(t));
      const px = x + scale * k * 0.082;
      const curl = 0.28 * Math.cos(t * 0.61);
      disk(px, y + h * 0.55, scale * 0.082, h, 1, 0.16, 0.015, 0.94, curl);
      disk(px, y + h * 0.34, scale * 0.06, h * 0.7, 1, 0.62, 0.01, 1, curl);
      const u = (time * 2.2 + k * 0.33 + 1) % 1;
      disk(px + 0.05 * Math.sin(t), y + scale * (0.2 + 0.4 * u), 0.025, 0.045, 1, 0.76, 0.09, (1 - u) * scale);
    }
    disk(x, y, 0.095 * scale, 0.105 * scale, 1, 0.96, 0.55, 1);
  }
  function lightning(x: number, y: number, time: number) {
    // Overlapping strokes with a luminous core and short, branching arcs.
    let px = x,
      py = y;
    for (let i = 1; i <= 16; i++) {
      const dx = x + 0.4 * Math.sin(i * 4.1 + Math.floor(time * 14)) - px;
      const dy = 0.57;
      const angle = Math.atan2(dy, dx);
      const length = Math.hypot(dx, dy) / 2;
      disk(px + dx / 2, py + dy / 2, length + 0.16, 0.18, 0.28, 0.5, 1, 0.47, angle);
      disk(px + dx / 2, py + dy / 2, length + 0.08, 0.07, 1, 0.78, 0.1, 1, angle);
      disk(px + dx / 2, py + dy / 2, length + 0.04, 0.036, 1, 1, 1, 1, angle);
      if (i % 3 === 1) disk(px - dx * 0.6, py + 0.22, 0.55, 0.026, 0.83, 0.94, 1, 0.9, dx < 0 ? 0.56 : -0.56);
      px += dx;
      py += dy;
    }
  }
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(g: Match, l: Layout, reduced = false) {
      const age = g.impact ? g.time - g.impact.time : 1;
      const shake = age < 0.15 && !reduced ? ((1 - age / 0.15) * gl.drawingBufferWidth) / l.width : 0;
      gl.viewport(
        Math.round(2.4 * shake * Math.sin(117 * age)),
        Math.round(1.6 * shake * Math.cos(91 * age)),
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
      );
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const b = g.ball,
        ready = g.phase === 'serve',
        live = g.phase === 'live';
      // Match the trapezoid drawn by Valley, including the sloping sidelines.
      const row = (z: number) => (-z * (z < 0 ? l.back : l.front)) / (court.depth * l.unit);
      const column = (x: number, z: number) => x * (1 - (0.15 * row(z) * l.unit) / l.front);
      const receiving = live && !g.side && g.receiver === 0;
      // Keep the landing ring visible for the first beat of a missed set.
      const grounded = g.phase === 'point' && g.reason === 'Grounded' && g.elapsed < 0.35;
      const set = (live || grounded) && !g.side && g.receiver === 0 && g.touches === 2;
      if (set) {
        const mark = setLanding(g);
        const z = mark.z,
          x = column(mark.x, z),
          y = row(z);
        disk(x, y, court.setRing, 0.183, 0.13, 0.08, 0.31, 0.9);
        disk(x, y, court.setRing - 0.05, 0.16, 1, 0.91, 0.12, 1);
        disk(x, y, court.setRing - 0.18, 0.12, 0.94, 0.37, 0.05, 1);
      }
      for (const [i, p] of g.players.entries()) {
        const x = column(p.x, p.z),
          y = row(p.z);
        if (p.diving) {
          const { weight } = divePose(p.diving);
          for (let k = -1; k <= 3; k++) {
            const z = p.z + k * 0.35 * weight * p.diveZ;
            disk(
              column(p.x + k * 0.35 * weight * p.direction, z),
              row(z),
              0.44,
              0.1,
              0.21,
              0.08,
              0.21,
              0.15 * weight,
            );
          }
        }
        disk(x, y, 0.57 - 0.11 * p.y, 0.102, 0.24, 0.11, 0.23, 0.35);
        if (!i) {
          disk(x, y, court.playerRing, 0.137, 1, 0.97, 0.7, 1);
          disk(x, y, 0.55, 0.105, 0.09, 0.29, 0.97, 1);
          disk(x, y, 0.45, 0.083, 0.09, 0.08, 0.36, 0.84);
        }
      }
      const submerged = g.pending?.kind === 'Shadow' && g.flight >= court.sink;
      const thunderAim = g.last === 0 && g.pending?.kind === 'Thunder' ? g.pending : null;
      const hidden = ghostHidden(g);
      const meteor = g.shot === 'Meteor';
      const bolts = live && (g.shot === 'Thunder' || meteor) ? g.decoy : null;
      if (bolts) {
        for (const spot of [b, bolts]) {
          const px = column(spot.x, spot.z),
            py = row(spot.z);
          disk(px, py, 0.57, 0.145, 0.27, 0.43, 1, 0.48);
          disk(px, py, 0.43, 0.098, 0.95, 0.98, 1, 0.76);
        }
      }
      if (!hidden && !set && !thunderAim && !submerged && !bolts)
        disk(column(b.x, b.z), row(b.z), 0.27, 0.072, 0.24, 0.08, 0.17, 0.38);
      const aiming =
        live && !g.side && g.last !== 0 && availableSpike(g) !== 'Tornado' ? g.aiming : null;
      const aimedPath = aiming ? spikePath(g) : null;
      const shadowAim = aiming && availableSpike(g) === 'Shadow';
      if (aiming && !shadowAim) {
        // The sight follows the stick. The dots still show timing penalties.
        const x = column(aimedPath?.target ?? spikeTarget(availableSpike(g), aiming.x), aiming.z);
        const y = row(aiming.z);
        disk(x, y, 0.52, 0.15, 0.07, 0.1, 0.27, 0.95);
        disk(x, y, 0.45, 0.12, 0.28, 1, 1, 1);
        disk(x, y, 0.31, 0.08, 0.07, 0.1, 0.27, 1);
        disk(x, y, 0.12, 0.04, 0.28, 1, 1, 1);
      } else if ((ready && !g.server) || (receiving && !set)) {
        const z = ready ? g.aimZ : interceptZ(g);
        const x = column(ready ? g.aim : intercept(g), z),
          y = row(z);
        const size = 0.49 + 0.07 * Math.sin(g.time * 9);
        disk(x, y, size, 0.141, 0.13, 0.08, 0.31, 0.88);
        disk(x, y, size * 0.91, 0.115, 1, 0.92, 0.13, 1);
        disk(x, y, size * 0.64, 0.068, 0.97, 0.34, 0.05, 1);
      }
      flush(l);
      gl.enable(gl.DEPTH_TEST);
      people.use(l);
      for (let i = 0; i < g.players.length; i++) {
        const p = g.players[i],
          m = models[i];
        const d = i < size ? 1 : -1;
        const motion = p.diving ? divePose(p.diving) : null,
          dive = motion?.weight ?? 0,
          leap = Math.min(1, p.y / court.jump);
        const shot = playerPose(g, i);
        const hasBall = (ready || g.phase === 'toss') && g.server * size === i;
        const quickHit = i === 0 && shot === 'Spike';
        const follow = p.swing ? Math.max(0, Math.min(1, (0.355 - p.swing) / (quickHit ? 0.12 : 0.21))) : 0;
        const weight = p.swing ? Math.min(1, p.swing / (quickHit ? 0.23 : 0.17)) : 1;
        const mix = (rest: number, active: number) => rest + (active - rest) * weight;
        const height = p.swing ? p.impact : b.y - p.y;
        const distance = p.swing ? p.impactReach : (b.x - p.x) * d;
        // Follow the last fraction of the reach with the shoulders and elbows.
        const reachFor = (ideal: number) => Math.max(-0.24, Math.min(0.24, distance - ideal));
        let left = -0.28,
          right = -0.28,
          bend = 0.58,
          wide = 0.1,
          lean = 0.068;
        let join = 0,
          extend = 0,
          cock = 0,
          reach = 0;
        let twist = 0;
        const landingProgress = 1 - p.landing / court.landingTime;
        const recover = p.landing ? Math.sin(Math.PI * Math.pow(landingProgress, 0.62)) : 0;
        let squat = 0;
        lean += recover * 0.24;
        if (hasBall && ready) {
          left = -1.18;
          right = -0.25;
          bend = 0.46;
        } else if (motion) {
          lean = motion.lean;
          left = motion.arm - 0.06 * dive;
          right = motion.arm + 0.06 * dive;
          bend = motion.elbow;
          wide -= 0.18 * dive;
        } else if (shot === 'Set') {
          // Cushion the descending ball above the forehead, then extend both elbows.
          const low = Math.min(0.6, Math.max(0, court.contact.set - height));
          left = right = mix(left, -1.93 - 0.51 * follow + low * 0.75);
          bend = mix(bend, 0.92 - 0.59 * follow);
          wide = mix(wide, 0);
          join = 0.54 * weight;
          extend = (0.33 + reachFor(court.reach.set) * 0.54) * weight;
          lean = mix(lean, -0.055 + reachFor(court.reach.set) * 0.39);
          squat = weight * (0.39 + low) * (1 - follow);
        } else if (shot === 'Jump' || shot === 'Windup') {
          const drawBack = shot === 'Windup' ? Math.min(1, (g.aiming?.held ?? 0) / 0.045) : 0;
          const readyArm = -0.28 - 0.42 * Math.min(1, leap * 3);
          left = readyArm + (-1.84 - readyArm) * drawBack;
          right = readyArm + (-3.67 - readyArm) * drawBack;
          bend -= 0.49 * drawBack;
          cock = 1.13 * drawBack;
          reach = 0.16 * drawBack;
          wide += 0.02 * drawBack;
          lean -= 0.248 * drawBack;
        } else if (shot === 'Spike' || shot === 'Jump serve' || shot === 'Float' || hasBall) {
          // Point with the left arm and draw the hitting elbow back. Uncoil as the ball arrives.
          const snap = p.swing ? 1 : b.vy > 0 ? 0 : Math.min(1, Math.max(0, (2.99 - height) / 0.56));
          const high = Math.min(0.26, Math.max(0, height - court.contact.spike));
          const low = Math.max(0, court.contact.spike - height);
          left = mix(left, -1.84 + snap * 0.58 + follow * 1.5);
          right = mix(
            right,
            -3.67 +
              1.13 * snap +
              1.76 * follow +
              low * 1.08 +
              (reachFor(court.reach.spike) * 0.75 - high * 0.41) * snap,
          );
          bend = mix(bend, 0.09);
          // Rotate the hitting shoulder into the shot and across the body on follow-through.
          twist = (snap * 0.36 + 0.14 * follow) * weight;
          cock = 1.13 * (1 - snap) * weight;
          reach =
            (0.16 + (0.22 + high * 1.06 + reachFor(court.reach.spike) * 0.6) * snap) * (1 - follow) * weight;
          wide = mix(wide, 0.12 * (1 - snap));
          lean = mix(lean, -0.18 + 0.17 * snap + 0.39 * follow);
        } else if (shot === 'Block' || (leap > 0.1 && shot === 'Ready')) {
          left = right = -2.72;
          bend = 0.48;
          lean = -0.09;
        } else if (shot === 'Bump' || shot === 'Return' || shot === 'Dig') {
          // Flat, joined forearms. Sink into a low reception and lift through the pass.
          const low = Math.min(0.64, Math.max(0, court.contact.bump - height));
          left = right = mix(left, -1.72 - 0.47 * follow + low * 0.96);
          bend = mix(bend, 0.055);
          join = weight;
          extend = reachFor(court.reach.bump) * 0.9 * weight;
          wide = mix(wide, 0);
          lean = mix(lean, 0.24 + low * 0.18 - 0.12 * follow + reachFor(court.reach.bump) * 0.43);
          squat = weight * (0.74 + 0.66 * low) * (1 - follow);
        }
        // Load both knees and sweep the arms back as the attacker plants for takeoff.
        if (live && g.touches === 2 && g.receiver === i && !p.airborne && !motion && shot === 'Ready') {
          const until = timeTo(g, contactHeight(g));
          const plant = Math.max(0, 1 - Math.abs(until - 0.49) / 0.22);
          squat = Math.max(squat, plant);
          lean += 0.31 * plant;
          left = right = left + plant * 0.78;
        }
        // Let a block land or a dive finish, then raise and shake both hands.
        const burn =
          motion || p.airborne || p.landing
            ? 0
            : Math.max(0, Math.min(1, (court.burn - p.burn - 0.18) * 6, p.burn * 7));
        gl.uniform1f(handHeat, Math.min(1, p.burn * 7) * (0.85 + 0.15 * Math.sin(g.time * 31)));
        if (burn > 0) {
          const shake = 0.19 * Math.sin(g.time * 22);
          left += (-0.74 + shake - left) * burn;
          right += (-0.74 - shake - right) * burn;
          bend += (0.95 - bend) * burn;
          lean *= 1 - burn;
          wide *= 1 - burn;
          join *= 1 - burn;
          extend *= 1 - burn;
        }
        const action = shot === 'Ready' ? 0 : weight;
        const running =
          Math.min(1, Math.hypot(p.vx, p.vz) / court.speed) * (1 - leap) * (1 - dive) * (1 - action);
        const stride = Math.sin(p.stride) * running;
        const bounce = 0.045 * Math.abs(stride) + 0.016 * Math.sin(g.time * 3 + i);
        const facing = d * (0.79 + 0.09 * p.vz * (1 - action) + 0.46 * action + 0.26 * running) + twist;
        gl.uniform2f(gait, Math.cos(p.stride) * running, running);
        gl.uniform4f(technique, join, extend, cock, reach);
        const turn = Math.atan2(p.direction, p.diveZ) - facing;
        const heading = facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dive * 1.5);
        const yaw = heading + (d * 0.43 - heading) * burn;
        if (burn > 0) {
          const scale = column(1, p.z);
          for (const side of [-1, 1]) {
            const angle = side > 0 ? left : right;
            // Project the bent arm from shoulder to palm with the athlete shader's joint lengths.
            const handY =
              2.96 - 0.65 * Math.cos(angle) - 0.78 * Math.cos(angle - bend) - 0.14 * Math.sin(angle - bend);
            const handZ =
              -0.65 * Math.sin(angle) - 0.78 * Math.sin(angle - bend) + 0.14 * Math.cos(angle - bend);
            const handX = side * 0.84 * Math.cos(yaw) + handZ * Math.sin(yaw);
            flames(
              column(p.x, p.z) + handX * 0.426 * scale,
              row(p.z) + handY * 0.426 * scale + bounce,
              g.time + 0.13 * side,
              burn * scale,
            );
          }
        }
        const cheer = i > 0 && g.phase === 'point' && g.point === (i < size ? 0 : 1)
          ? victoryPose(volleyballCast(i,size).id, g.elapsed) : null;
        squat = Math.max(squat, recover * 1.2);
        gl.uniform4f(
          landing,
          motion?.thigh ?? -0.53 * squat,
          motion?.knee ?? 1.06 * squat,
          motion?.drop ?? 0.25 * squat,
          (dive * Math.abs(p.diveZ) * (p.diveZ < 0 ? l.back : l.front)) / (court.depth * l.unit),
        );
        gl.uniform1f(perspective, column(1, p.z));
        gl.uniform4f(
          place,
          column(p.x, p.z),
          p.y * column(1, p.z) + row(p.z) + bounce + (cheer?.hop ?? 0),
          yaw + (cheer?.turn ?? 0),
          -0.16 * p.z + i * 0.003,
        );
        gl.uniform4f(pose, stride * 0.73, leap, lean + (cheer?.lean ?? 0), dive);
        gl.uniform4f(arms, cheer?.left ?? left, cheer?.right ?? right, cheer?.bend ?? bend, cheer?.spread ?? wide);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.elements);
        for (const bind of limbs) bind();
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
      if (aiming || ((ready || g.phase === 'toss') && !g.server)) {
        const path = aimedPath ?? servePath(g, g.phase === 'toss');
        const preview = aimedPath?.power;
        for (let i = 1; i <= 32; i++) {
          if (aiming && (shadowAim || preview === 'Thunder' || preview === 'Meteor')) {
            const u = i / 32;
            if (shadowAim)
              disk(
                column(b.x, b.z),
                row(b.z) + b.y * column(1, b.z) * (1 - u),
                0.07,
                0.04,
                0.23,
                0.07,
                0.35,
                0.8,
              );
            else disk(column(b.x, b.z), row(b.z) + b.y * column(1, b.z) + u * 5, 0.045, 0.045, 1, 0.91, 0.2, 1);
            continue;
          }
          const { x, y, z } = sample(path, (i / 32) * path.duration);
          const r = i % 4 === 0 ? 0.089 : 0.061;
          disk(column(x, z), y * column(1, z) + row(z), r + 0.029, r + 0.029, 0.13, 0.08, 0.31, 0.77);
          disk(column(x, z), y * column(1, z) + row(z), r, r, 1, 1, 0.81, 1);
        }
      }
      const r = court.radius * column(1, b.z);
      const sx = column;
      const sy = (y: number, z: number) => y * column(1, z) + row(z);
      // Fit high sets below the score on short screens. Keep hand contact and the floor at true scale.
      const ballY = (height: number, z: number) => {
        if (height <= 4.15 || g.pending) return sy(height, z);
        const base = sy(4.15, z);
        const room = Math.max(0.1, (l.ground - 45) / l.unit - court.radius * column(1, z) - base);
        const rise = sy(height, z) - base;
        return base + room * Math.tanh(rise / room);
      };
      const fire = g.shot === 'Fire';
      if (thunderAim) {
        const { x, z, until } = thunderAim;
        const cx = sx(x, z),
          cy = row(z);
        const width = 0.53 + 0.55 * (1 - g.flight / until);
        // Leave the defender visible through the shrinking sight.
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12;
          const px = cx + Math.cos(a) * width,
            py = cy + Math.sin(a) * width * 0.46;
          const angle = Math.atan2(0.46 * Math.cos(a), -Math.sin(a));
          disk(px, py, width * 0.18, 0.055, 0.12, 0.08, 0.32, 0.9, angle);
          disk(px, py, width * 0.16, 0.036, 1, 0.9, 0.14, 1, angle);
        }
        disk(cx, cy, 0.115, 0.085, 0.12, 0.08, 0.32, 1);
        disk(cx, cy, 0.08, 0.055, 1, 0.91, 0.17, 1);
        for (const side of [-1, 1]) {
          disk(cx + width * side, cy, 0.2, 0.03, 1, 1, 1, 1);
          disk(cx, cy + width * 0.46 * side, 0.03, 0.15, 1, 1, 1, 1);
        }
        for (let i = 1; i <= 16 && i * 0.015 < g.flight; i++) {
          disk(sx(b.x, b.z), sy(b.y - i * 0.24, b.z), 0.21 - i * 0.011, 0.26, 1, 0.85, 0.14, 1 - i / 17);
        }
      } else if (submerged && g.pending?.kind === 'Shadow') {
        for (let i = 12; i > 0; i--) {
          const t = g.flight - i * 0.012;
          if (t < court.sink) continue;
          const tail = shadowPosition(g.pending, t);
          const fade = 1 - i / 13;
          disk(sx(tail.x, tail.z), row(tail.z), 0.45 * fade, 0.15 * fade, 0.29, 0.06, 0.53, fade * 0.65);
        }
        const cx = sx(b.x, b.z),
          cy = row(b.z);
        const pulse = 0.05 * Math.sin(20 * g.flight);
        disk(cx, cy, 0.62 + pulse, 0.2, 0.46, 0.16, 0.87, 0.55);
        disk(cx, cy, 0.5 + pulse, 0.15, 0.1, 0.05, 0.2, 1);
        disk(cx, cy, 0.36, 0.115, 0.02, 0.01, 0.07, 1);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + 6 * g.flight;
          disk(cx + 0.55 * Math.cos(a), cy + 0.17 * Math.sin(a), 0.045, 0.024, 0.87, 0.68, 1, 0.9);
        }
      } else if (bolts) {
        // Both bolts mask their cores initially. Only the real one reveals a ball.
        for (const spot of [b, bolts]) {
          const x = sx(spot.x, spot.z),
            y = sy(b.y, spot.z);
          const size = court.radius * column(1, spot.z);
          if (meteor) {
            for (let i = 13; i >= 0; i--) {
              const v = 1 - i / 15;
              disk(
                x + Math.sin(i * 1.4 + g.time * 33) * 0.095,
                y + i * 0.14,
                0.39 * v,
                0.38 * v,
                1,
                0.17 + 0.5 * v,
                0.08,
                v,
              );
            }
            disk(x, y, size + 0.15, size + 0.15, 1, 0.3, 0.05, 0.64);
            disk(x, y, size, size, 0.38, 0.12, 0.14, 1);
            for (let j = 0; j < 4; j++)
              disk(
                x + 0.14 * Math.cos(j * 1.57 + g.time * 7),
                y + 0.14 * Math.sin(j * 1.57 + g.time * 7),
                0.06,
                0.05,
                1,
                0.6,
                0.08,
                1,
              );
            continue;
          }
          lightning(x, y, g.flight + (spot === b ? 0 : 0.37));
          disk(x, y, size + 0.23, size + 0.23, 0.35, 0.65, 1, 0.35);
          disk(x, y, size + 0.09, size + 0.09, 1, 0.91, 0.19, 1);
          disk(x, y, size, size, 0.87, 0.97, 1, 1);
          for (let k = 0; k < 7; k++) {
            const angle = g.flight * 10 + (k * Math.PI * 2) / 7;
            disk(
              x + Math.cos(angle) * 0.45,
              y + Math.sin(angle) * 0.45,
              0.085,
              0.022,
              1,
              0.98,
              0.63,
              0.9,
              angle,
            );
          }
        }
      } else if (live && g.shot !== 'Normal') {
        // Trace the actual trajectory backwards, including the curve of a banana spike.
        const magic = g.shot === 'Magic';
        const frost = g.shot === 'Frost';
        if (g.shot === 'Tornado') {
          for (let j = 0; j < 5; j++) {
            const angle = g.time * 21 + j * 0.54;
            const w = 0.27 + j * 0.072;
            disk(
              sx(b.x, b.z) + 0.12 * Math.cos(angle),
              sy(b.y, b.z) + (j - 2) * 0.17,
              w,
              0.055,
              0.6,
              1,
              0.96,
              0.85,
              0.24 * Math.sin(angle),
            );
          }
        }
        const tint =
          g.shot === 'Tornado'
            ? [0.07, 0.96, 0.77]
            : g.shot === 'Shadow'
              ? [0.37, 0.11, 0.74]
              : magic
                ? [0.79, 0.37, 1]
                : frost
                  ? [0.2, 0.95, 1]
                  : g.shot === 'Drop'
                    ? [0.58, 1, 0.19]
                    : [1, 0.85, 0.05];
        const count = 24;
        // The second sphere takes a wider path but never joins the physics simulation.
        const illusionX = (x: number, t: number) => x + 1.6 * t;
        for (let i = count; i > 0; i--) {
          const t = i * (fire ? 0.008 : 0.011);
          if (t > g.flight) continue;
          const { x, y, z } = sample(b, -t);
          const u = 1 - i / (count + 1);
          const px = sx(x, z),
            py = sy(y, z);
          if (fire) {
            const wobble = Math.sin(i * 0.7 + g.flight * 36) * (1 - u) * 0.11;
            const width = 0.045 + 0.31 * u;
            disk(px, py + wobble, width * 1.55, width * 1.55, 1, 0.12, 0.01, 0.14 * u);
            disk(px, py + wobble, width, width, 1, 0.16 + 0.36 * u, 0.015, 0.86 * u);
            disk(px, py, width * 0.72, width * 0.7, 1, 0.79 + 0.2 * u, 0.19, 0.95 * u);
            const flicker = Math.sin(g.flight * 32 + i * 0.52);
            disk(px, py + width * (0.8 + 0.44 * flicker), 0.12 * u, 0.135 * u, 1, 0.36, 0.02, 0.9 * u);
            const ember = py + Math.sin(1.9 * i + g.flight * 15) * (0.42 + 0.19 * (1 - u));
            if (i % 2 === 0) disk(px, ember, 0.07, 0.033, 1, 0.75, 0.1, 0.85);
          } else {
            disk(px, py, 0.07 + 0.18 * u, 0.07 + 0.18 * u, tint[0], tint[1], tint[2], 0.69 * u);
            if (magic) {
              const dz = z + g.decoyZ * (g.flight - t);
              disk(
                sx(illusionX(x, g.flight - t), dz),
                sy(y, dz),
                0.05 + 0.16 * u,
                0.05 + 0.16 * u,
                0.77,
                0.42,
                1,
                0.59 * u,
              );
            }
            if (frost && i % 3 === 0) {
              const sparkle = py + 0.32 * Math.sin(i * 2 + g.flight * 14);
              disk(px, sparkle, 0.09, 0.022, 1, 1, 1, u);
              disk(px, sparkle, 0.022, 0.09, 1, 1, 1, u);
            }
          }
        }
        if (magic) {
          const z = b.z + g.decoyZ * g.flight;
          disk(sx(illusionX(b.x, g.flight), z), sy(b.y, z), r + 0.09, r + 0.09, 0.71, 0.41, 1, 0.7);
          disk(sx(illusionX(b.x, g.flight), z), sy(b.y, z), r, r, 0, g.flight * b.vx, 0, -0.83);
        }
        if (g.frozen !== null) {
          const p = g.players[g.frozen];
          const x = sx(p.x, p.z),
            y = sy(p.y, p.z);
          disk(x, y, 0.64, 0.13, 0.36, 0.98, 1, 0.85);
          disk(x, y + 0.92, 0.64, 1.14, 0.32, 0.9, 1, 0.48);
          for (let i = 0; i < 3; i++) disk(x, y + 2.24, 0.25, 0.036, 0.85, 1, 1, 1, (Math.PI * i) / 3);
        }
      } else if (live && !hidden) {
        for (let i = 8; i > 0; i--) {
          const t = i * 0.014;
          if (t > g.flight) continue;
          const { x, y, z } = sample(b, -t);
          const r = 0.24 - i * 0.024;
          disk(column(x, z), ballY(y, z), r, r, 1, g.hit === 'Spike' ? 0.54 : 0.92, 0.22, 0.53 - i * 0.056);
        }
      }
      if (g.impact && age < 0.17 && !reduced) {
        const { x, y, z, perfect } = g.impact;
        const u = age / 0.17;
        const px = sx(x, z),
          py = sy(y, z);
        disk(px, py, 0.48, 0.48, 1, 0.94, 0.53, 0.58 * (1 - u));
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6;
          const dist = 0.32 + u * (j % 2 ? 0.54 : 0.88);
          disk(
            px + Math.cos(a) * dist,
            py + Math.sin(a) * dist,
            0.22 * (1 - u),
            0.042,
            1,
            perfect ? 0.82 : 1,
            perfect ? 0.15 : 1,
            1 - u,
            a,
          );
        }
      }
      if (!hidden && !submerged && (!bolts || g.flight >= (meteor ? 0.61 : court.thunderReveal))) {
        const spin = g.hit === 'Float' ? 0.9 : g.hit === 'Spike' ? Math.sign(b.vx || 1) * 18 : b.vx || 9;
        disk(column(b.x, b.z), ballY(b.y, b.z), r, r, fire ? 1 : 0, live ? g.flight * spin : 0, 0, -1);
      }
      flush(l);
      gl.endFrameEXP?.();
    },
    dispose() {
      for (const m of models) {
        gl.deleteBuffer(m.buffer);
        gl.deleteBuffer(m.elements);
      }
      gl.deleteBuffer(batch);
      gl.deleteProgram(people.pr);
      gl.deleteProgram(sprites.pr);
    },
  };
}
