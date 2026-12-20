import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { presets, type Look } from '../../character/catalog';
import { program, athlete, vertex, fragment, spriteBatch, spriteVertex } from '../sports/athletes';
import {
  rules,
  shotAim,
  trajectory,
  passTarget,
  power,
  shotCurve,
  lateral,
  type Match,
} from '../../games/football/engine';
import { kits, type Shot } from '../../games/football/shots';
import { spikes } from '../../games/volleyball/spikes';

const ballFragment = `
precision mediump float;
varying vec2 coord;
varying vec4 color;
void main(){
 float r=length(coord);
 if(r>1.) discard;
 if(color.a>=0.) { gl_FragColor=color; return; }
 float a=atan(coord.y,coord.x);
 float sector=6.283185/5.;
 float edge=cos(mod(a,sector)-.5*sector)*r;
 float seam=abs(sin((a+sector*.5)*2.5));
 vec3 c=edge<.31||edge>.72||r>.91?vec3(.045,.035,.14):vec3(.95,.99,1.);
 if(seam<.054)c*=.45;
 c*=1.04-.23*r*r+.2*coord.y;
 gl_FragColor=vec4(c,-color.a);
}`;

// These fractions match the ground plane in tools/render-football.cjs.
export function layout(width: number, height: number) {
  const h = Math.min(height, width * 0.78),
    w = Math.min(width, height * 2.52);
  return { width, height, h, w, ground: height / 2 + 0.075 * h, unit: Math.min(w / 48, h / 22) };
}
export function scene(gl: GL, look: Look, kit: keyof typeof kits) {
  const people = program(gl, vertex, fragment),
    sprites = program(gl, spriteVertex, ballFragment);
  const { disk, flush, batch } = spriteBatch(gl, sprites);
  const limbs = [
    people.attr('aPos', 3, 11, 0),
    people.attr('aN', 3, 11, 3),
    people.attr('aColor', 3, 11, 6),
    people.attr('part', 1, 11, 10),
  ];
  const perspective = people.loc('perspective'),
    place = people.loc('place'),
    pose = people.loc('pose'),
    arms = people.loc('arms'),
    gait = people.loc('gait'),
    landing = people.loc('landing'),
    kickRoll = people.loc('kickRoll');
  const models = Array.from({ length: 14 }, (_, i) => {
    const clothes =
      i === 0
        ? { shirt: '#ffb316', trim: '#201945' }
        : i === 7
          ? { shirt: '#1bb747', trim: '#f9fff2' }
          : i < 7
            ? kits[kit]
            : { shirt: '#ef123b', trim: '#ffffff' };
    return athlete(
      gl,
      {
        ...(i === 6 ? look : presets[(i * 5 + 2) % presets.length].look),
        outfit: 'Jersey',
        height: 170,
        fabric: clothes.shirt,
        trim: clothes.trim,
      },
      true,
    );
  });
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(g: Match, l: ReturnType<typeof layout>, axis: number, aim: number, preview?: Shot) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const size = (z: number) => 1 + (0.13 * z) / rules.width;
      const sx = (x: number, z: number) => (x * size(z) * l.w) / 50 / l.unit;
      const sy = (z: number) => (((-z * 34) / 1200) * l.h) / l.unit;
      const b = g.ball,
        f = g.flight;
      for (const p of g.players) {
        const x = sx(p.x, p.z),
          y = sy(p.z);
        disk(x + 0.1, y - 0.024, 0.81, 0.29, 0.04, 0.07, 0.2, 0.33);
        if (p.id === g.selected) {
          if (g.sprint && !g.exhausted && Math.hypot(p.vx, p.vz) > 6) {
            for (let j = 1; j <= 8; j++)
              disk(
                sx(p.x - j * p.vx * 0.028, p.z - j * p.vz * 0.028),
                sy(p.z - j * p.vz * 0.028),
                0.32,
                0.13,
                1,
                0.92,
                0.36,
                0.73 - j * 0.08,
              );
          }
          disk(x, y, 1.02, 0.42, 0.04, 0.08, 0.29, 1);
          disk(x, y, 0.94, 0.356, 1, 0.92, 0.16, 1);
          disk(x, y, 0.72, 0.249, 0.06, 0.28, 0.78, 1);
        } else if (p.id === g.owner || p.id === g.target) {
          disk(x, y, 0.89, 0.32, 1, 0.96, 1, 0.9);
          disk(x, y, 0.72, 0.22, p.side ? 0.88 : 0.1, 0.11, p.side ? 0.2 : 0.88, 1);
        }
      }
      if (g.phase === 'play' && !g.charging && g.owner === g.selected && (axis || aim)) {
        const recipient = g.players[passTarget(g, g.players[g.owner], axis, aim, false)];
        for (let i = 0; i < 10; i++) {
          const angle = (i * Math.PI) / 5;
          disk(
            sx(recipient.x, recipient.z) + 0.94 * Math.cos(angle),
            sy(recipient.z) + 0.36 * Math.sin(angle),
            0.09,
            0.07,
            0.76,
            1,
            0.88,
            0.96,
          );
        }
      }
      if (g.charging) {
        const shot = g.cooldown ? 'Normal' : (preview ?? power(g));
        const z = shotAim(g, aim),
          curve = shotCurve(shot, z, rules.half - b.x);
        for (let i = 0; i <= 22; i++) {
          const t = i / 22,
            h = lateral(shot, b.z, z, curve, t);
          disk(sx(b.x + (rules.half - b.x) * t, h), sy(h), 0.073, 0.073, 1, 1, 0.6, 0.8);
        }
        disk(sx(20, z), sy(z), 0.48, 0.26, 1, 0.35, 0.13, 1);
        disk(sx(20, z), sy(z), 0.32, 0.16, 1, 0.98, 0.62, 1);
      }
      disk(sx(b.x, b.z), sy(b.z), 0.44, 0.18, 0.04, 0.04, 0.21, 0.57);
      flush(l);
      gl.enable(gl.DEPTH_TEST);
      people.use(l);
      for (const p of g.players) {
        const m = models[p.id],
          run = Math.min(1, Math.hypot(p.vx, p.vz) / 5);
        const stride = Math.sin(p.stride) * run;
        const dive = Math.sin((Math.PI * p.dive) / 0.46),
          slide = Math.sin((Math.PI * p.slide) / 0.31),
          kick = Math.sin((Math.PI * p.kick) / 0.32);
        const celebration = g.phase === 'goal' && p.side !== g.kickoff;
        const bounce = celebration ? 0.45 * Math.abs(Math.sin(8 * g.delay + p.id)) : 0.075 * Math.abs(stride);
        const yaw = p.keeper && dive > 0 ? p.yaw * (1 - dive) : p.yaw;
        gl.uniform1f(perspective, 1.04 * size(p.z));
        gl.uniform4f(place, sx(p.x, p.z), sy(p.z) + bounce + 0.21 * dive, yaw, -p.z * 0.064);
        gl.uniform4f(
          pose,
          stride * 0.75 * (1 - kick),
          0,
          0.025 + 0.15 * run - 0.46 * slide - 0.12 * kick,
          0.15 * dive,
        );
        const running = run * (1 - kick) * (1 - dive) * (1 - slide);
        gl.uniform2f(gait, Math.cos(p.stride) * running, running);
        gl.uniform4f(landing, -slide * 0.52, 0.52 * slide, 0.82 * slide + 0.54 * Math.min(1, p.stun * 4), 0.18);
        gl.uniform2f(kickRoll, 1.13 * kick + 0.75 * slide, (p.side ? 1 : -1) * dive * 1.12);
        const spread = celebration ? 2.3 : p.keeper ? 0.54 + dive : 0.1 + 0.65 * kick;
        gl.uniform4f(arms, -0.2, -0.2, 0.53 * (1 - dive), spread);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.elements);
        for (const bind of limbs) bind();
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
      for (const p of g.players) {
        const x = sx(p.x, p.z),
          y = sy(p.z),
          h = size(p.z);
        if (p.frozen) {
          disk(x, y + h, 0.73, 1.38, 0.36, 1, 1, 0.56);
          for (let j = 0; j < 3; j++) disk(x, y + 2.53, 0.28, 0.04, 0.95, 1, 1, 1, (j * Math.PI) / 3);
        }
        if (g.selected === p.id) {
          const top = y + 3.04 * h + 0.09 * Math.sin(6 * g.time);
          for (const d of [-1, 1]) {
            disk(x + 0.14 * d, top, 0.285, 0.129, 0.06, 0.06, 0.21, 1, d * 0.72);
            disk(x + 0.14 * d, top, 0.211, 0.085, 1, 0.92, 0.11, 1, d * 0.72);
          }
          if (g.sprint || g.stamina < 0.99) {
            disk(x, top + 0.34, 0.71, 0.108, 0.03, 0.06, 0.2, 0.87);
            disk(
              x - 0.66 * (1 - g.stamina),
              top + 0.34,
              0.66 * g.stamina,
              0.072,
              1,
              g.exhausted ? 0.28 : 0.89,
              0.12,
              1,
            );
          }
        }
      }
      if (f) {
        const color = spikes[f.shot].color;
        const tint = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
        const count = f.kind === 'shot' ? 22 : 7;
        for (let i = count; i > 0; i--) {
          const age = f.age - i * 0.011;
          if (age < 0) continue;
          const q = trajectory(f, age),
            r = 1 - i / (count + 1),
            x = sx(q.x, q.z),
            y = sy(q.z) + q.y;
          if (f.shot === 'Fire') {
            disk(x, y, 0.54 * r, 0.47 * r, 1, 0.15, 0.025, 0.66);
            disk(x, y, 0.4 * r, 0.31 * r, 1, 0.75, 0.08, 1);
            disk(x, y + Math.sin(i * 11 + age * 27) * 0.46, 0.08, 0.053, 1, 0.89, 0.04, 0.8);
          } else if (f.shot === 'Thunder') {
            const wiggle = 0.29 * Math.sin(i * 2.5 + g.time * 49);
            disk(x, y + wiggle, 0.39, 0.13, 0.57, 0.55, 1, 0.77, wiggle);
            disk(x, y + wiggle, 0.32, 0.057, 1, 1, 0.55, 1, wiggle);
          } else {
            disk(x, y, 0.34 * r, 0.32 * r, tint[0], tint[1], tint[2], 0.8 * r);
            if (f.shot === 'Magic') {
              const z = q.z - (2 * f.end.z * age) / f.duration;
              disk(sx(q.x, z), sy(z) + q.y, 0.29 * r, 0.29 * r, 0.7, 0.32, 1, r * 0.8);
            }
          }
        }
        if (f.shot === 'Magic') {
          const z = b.z - (2 * f.end.z * f.age) / f.duration;
          disk(sx(b.x, z), sy(z) + b.y, 0.41, 0.41, 0, 0, 0, -0.84, g.time * 14);
        }
      }
      const x = sx(b.x, b.z),
        y = sy(b.z) + b.y,
        r = 0.42 * size(b.z);
      if (f?.shot === 'Shadow' && f.age / f.duration < 0.76) {
        disk(x, y - 0.2, 0.59, 0.26, 0.14, 0.03, 0.26, 0.98);
        disk(x, y - 0.2, 0.38, 0.14, 0.78, 0.38, 1, 0.9);
      } else {
        disk(x, y, r + 0.04, r + 0.04, 1, 1, 1, 0.96);
        disk(x, y, r, r, 0, 0, 0, -1, b.x * 1.16 + b.z * 0.51);
      }
      if (g.phase === 'goal') {
        for (let i = 1; i <= 84; i++) {
          const age = 1.55 - g.delay,
            s = i % 2 ? 1 : -1;
          const u = 0.22 + Math.abs(Math.sin(i * 74)) * 0.79;
          disk(
            s * ((l.width * 0.46) / l.unit - age * u * 21),
            -8 + (29 * u + 6) * age - 16 * age * age,
            0.175,
            0.079,
            i % 2,
            1 - (i % 3) * 0.32,
            (i % 3) * 0.49,
            1,
            i + age * 8,
          );
        }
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
