import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import pitch from '../../games/football/pitch.json';
import { layout, projectX, perspectiveAt } from './camera';
import { enteringPlayers, entranceDuration } from './entrance';
import { presets, type Look } from '../../character/catalog';
import { program, athlete, vertex, fragment, spriteBatch, spriteVertex } from '../sports/athletes';
import {
  rules,
  shotPlan,
  tacklePose,
  trajectory,
  passMarker,
  power,
  type Match,
} from '../../games/football/engine';
import { closestBlocker } from '../../games/football/tactics';
import { bibs, kits, type Shot } from '../../games/football/shots';
import { spikes } from '../../games/volleyball/spikes';

const ballFragment = `
precision mediump float;
varying vec2 coord;
varying vec4 color;
void main(){
 float r=length(coord);
 if(r>1.) discard;
 if(color.a>=0.) { gl_FragColor=color; return; }
 // Reconstruct the sphere and rotate its surface into ball space.
 vec3 n=vec3(coord,sqrt(max(0.,1.-r*r)));
 vec3 v=-color.rgb;
 float w=sqrt(max(0.,1.-dot(v,v)));
 vec3 p=n+2.*cross(v,cross(v,n)+w*n);
 // Clip each dark panel against the five adjacent icosahedron vertices.
 vec3 t=abs(p);
 vec3 nearest=.525731*t+.850651*t.yzx;
 float d=max(nearest.x,max(nearest.y,nearest.z));
 vec3 opposite=abs(.525731*t-.850651*t.yzx);
 float next=max(max(min(nearest.x,nearest.y),min(max(nearest.x,nearest.y),nearest.z)),
                max(opposite.x,max(opposite.y,opposite.z)));
 vec3 leather=mix(vec3(.94,.97,1.),vec3(.025,.042,.105),smoothstep(.17,.27,d-next));
 float diffuse=max(0.,dot(n,normalize(vec3(-.45,.7,.62))));
 vec3 c=leather*(.48+.56*diffuse)+.18*pow(diffuse,16.);
 gl_FragColor=vec4(c,-color.a*(1.-smoothstep(.90,1.,r)));
}`;

export function scene(gl: GL, look: Look, kit: keyof typeof kits) {
  const people = program(gl, vertex, fragment),
    sprites = program(gl, spriteVertex, ballFragment);
  const { disk, flush, batch } = spriteBatch(gl, sprites);
  const limbs = [
    people.attr('aPos', 3, 11, 0),
    people.attr('aN', 3, 11, 3),
    people.attr('aColor', 4, 11, 6),
    people.attr('part', 1, 11, 10),
  ];
  const perspective = people.loc('perspective'),
    place = people.loc('place'),
    pose = people.loc('pose'),
    arms = people.loc('arms'),
    gait = people.loc('gait'),
    landing = people.loc('landing'),
    saveLean = people.loc('saveLean'),
    technique = people.loc('technique'),
    feetFirst = people.loc('feetFirst'),
    kickRoll = people.loc('kickRoll');
  const models = Array.from({ length: 2 * rules.teamSize }, (_, i) => {
    const home = i < rules.teamSize;
    const keeper = i % rules.teamSize === 0;
    const bib = home ? bibs.home : bibs.away;
    const clothes = keeper
      ? { shirt: home ? '#02c6eb' : '#892bdf', trim: bib.color }
      : home
        ? kits[kit]
        : { shirt: '#fffaf0', trim: '#852139' };
    return athlete(
      gl,
      {
        ...(i === rules.striker ? look : presets[(i * 5 + 2) % presets.length].look),
        outfit: 'Jersey',
        height: 170,
        fabric: clothes.shirt,
        trim: clothes.trim,
      },
      true,
      keeper ? undefined : bib,
    );
  });
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(
      g: Match,
      l: ReturnType<typeof layout>,
      axis: number,
      aim: number,
      preview?: Shot,
      entrance = entranceDuration,
    ) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const size = perspectiveAt;
      const sx = (x: number, z: number) => (projectX(x, z) * l.width) / l.unit;
      const sy = (z: number, height = 0) =>
        (((height * pitch.heightScale * size(z) - z * pitch.depthScale) / pitch.height) * l.height) / l.unit;
      const players = enteringPlayers(g.players, entrance);
      const entering = players !== g.players;
      const b = g.ball,
        f = g.flight;
      for (const p of players) {
        const x = sx(p.x, p.z),
          y = sy(p.z);
        disk(x + 0.1, y - 0.024, 0.81, 0.29, 0.04, 0.07, 0.2, 0.33);
        if (entering) continue;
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
      if (g.phase === 'freeKick') {
        const x = sx(b.x, b.z),
          y = sy(b.z);
        disk(x, y, 0.75, 0.32, 1, 0.87, 0.16, 1);
        disk(x, y, 0.63, 0.24, 0.08, 0.18, 0.09, 0.9);
      }
      const recipient = passMarker(g, axis, aim);
      if (recipient) {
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
        const plan = shotPlan(g, axis, aim, shot);
        for (let i = 1; i < 24; i++) {
          const q = trajectory(plan, (plan.duration * i) / 24);
          disk(sx(q.x, q.z), sy(q.z, q.y), 0.087, 0.087, 1, 1, 0.6, 0.9);
        }
        const target = trajectory(plan, plan.duration);
        const tx = sx(target.x, target.z),
          ty = sy(target.z, target.y);
        disk(tx, ty, 0.44, 0.44, 1, 0.35, 0.13, 1);
        disk(tx, ty, 0.28, 0.28, 1, 0.98, 0.62, 1);
      }
      disk(sx(b.x, b.z), sy(b.z), 0.33, 0.13, 0.04, 0.04, 0.21, 0.57);
      flush(l);
      gl.enable(gl.DEPTH_TEST);
      people.use(l);
      const blocker = g.charging && g.phase === 'play' ? closestBlocker(g) : -1;
      for (const p of players) {
        const m = models[p.id],
          run = Math.min(1, Math.hypot(p.vx, p.vz) / 5);
        const stride = Math.sin(p.stride) * run;
        const progress = p.dive ? 1 - p.dive / 0.46 : 0,
          dive = Math.sin(Math.PI * progress),
          reach = Math.sin(Math.PI * Math.min(1, progress * 1.45)),
          recover = Math.max(0, Math.sin((Math.PI * (progress - 0.55)) / 0.45)),
          turn = p.diveSide > 0 ? 0.48 : Math.PI - 0.48,
          contact = tacklePose(p),
          slide = p.sliding ? contact : 0,
          poke = p.sliding ? 0 : contact,
          kick = Math.sin((Math.PI * p.kick) / 0.32);
        // Set the feet and bend both knees as the runner closes the shooting lane.
        const brace =
          p.id === blocker ? (1 - run) * Math.min(1, Math.max(0, 4 - Math.hypot(p.x - b.x, p.z - b.z))) : 0;
        const sitting = p.bench === 'seated';
        const celebration = !p.bench && g.phase === 'goal' && p.side !== g.kickoff;
        const bounce = celebration
          ? 0.45 * Math.abs(Math.sin(8 * g.delay + p.id))
          : 0.075 * Math.abs(stride) * (1 - contact);
        const yaw = p.yaw * (1 - dive) + (p.side ? -1 : 1) * turn * dive;
        // Clear the oversized studio head with both gloves at full extension.
        gl.uniform4f(technique, 0, 0.62 * dive, 0, 0);
        gl.uniform1f(saveLean, dive * (1.52 - 0.75 * p.diveHeight));
        gl.uniform1f(feetFirst, slide);
        const tunnelScale = entering ? 1 - Math.max(0, -rules.width - p.z) * 0.22 : 1;
        gl.uniform1f(perspective, 1.04 * size(p.z) * tunnelScale);
        gl.uniform4f(
          place,
          sx(p.x, p.z),
          sy(p.z) + bounce + (0.08 + 0.52 * p.diveHeight) * reach - 0.19 * recover,
          yaw,
          (-p.z / rules.width) * 0.71,
        );
        gl.uniform4f(
          pose,
          stride * 0.75 * (1 - dive) * (1 - kick) * (1 - contact),
          0,
          (0.025 + 0.15 * run) * (1 - contact) - 1.02 * slide + 0.26 * poke - 0.12 * kick + 0.17 * brace,
          0,
        );
        const running = run * (1 - kick) * (1 - dive) * (1 - contact);
        gl.uniform2f(gait, Math.cos(p.stride) * running, running);
        gl.uniform4f(
          landing,
          sitting ? -1.48 : -0.5 * recover - 0.31 * poke - 0.34 * brace,
          sitting ? 1.48 : 0.48 * dive + 0.48 * recover + 0.52 * poke + 0.68 * brace,
          sitting
            ? 0.7
            : 1.32 * slide * slide +
                0.12 * poke +
                0.09 * brace +
                (p.followThrough ? 0 : 0.54 * Math.min(1, p.stun * 4)),
          0.18 + 0.44 * dive,
        );
        gl.uniform2f(kickRoll, 1.13 * kick + 1.16 * poke, 0);
        const spread = celebration
          ? 2.3
          : p.keeper
            ? 0.54 - 0.74 * dive
            : 0.1 + 0.65 * kick + 0.54 * contact + 0.28 * brace;
        if (sitting) gl.uniform4f(arms, -0.34, -0.34, 1.04, 0.04);
        else if (p.dive)
          gl.uniform4f(arms, -0.2 - 2.76 * dive, -0.2 - 2.63 * dive, 0.58 - 0.45 * dive, spread);
        else gl.uniform4f(arms, -0.2, -0.2, 0.53 * (1 - dive), spread);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.elements);
        for (const bind of limbs) bind();
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
      if (!entering)
        for (const p of players) {
          const x = sx(p.x, p.z),
            y = sy(p.z),
            h = size(p.z);
          if (p.bench === 'leaving') {
            // Yellow marker follows the offender on the run to the stand.
            disk(x, y + 2.82 * h, 0.22, 0.29, 0.11, 0.08, 0.12, 1);
            disk(x, y + 2.82 * h, 0.16, 0.22, 1, 0.83, 0.1, 1);
          }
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
      const [qx, qy, qz, qw] = g.roll;
      const sign = qw < 0 ? -1 : 1;
      const ball = (x: number, z: number, alpha: number) => {
        const r = 0.32 * size(z);
        disk(sx(x, z), sy(z, b.y), r, r, sign * qx, sign * qy, sign * qz, -alpha);
      };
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
            y = sy(q.z, q.y);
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
              disk(sx(q.x, z), sy(z, q.y), 0.29 * r, 0.29 * r, 0.7, 0.32, 1, r * 0.8);
            }
          }
        }
        if (f.shot === 'Magic') {
          const z = b.z - (2 * f.end.z * f.age) / f.duration;
          ball(b.x, z, 0.84);
        }
      }
      const x = sx(b.x, b.z),
        y = sy(b.z, b.y);
      if (f?.shot === 'Shadow' && f.age / f.duration < 0.76) {
        disk(x, y - 0.2, 0.59, 0.26, 0.14, 0.03, 0.26, 0.98);
        disk(x, y - 0.2, 0.38, 0.14, 0.78, 0.38, 1, 0.9);
      } else {
        ball(b.x, b.z, 1);
      }
      if (g.phase === 'goal') {
        for (let i = 1; i <= 84; i++) {
          const age = 1.55 - g.delay,
            s = i % 2 ? 1 : -1;
          const u = 0.22 + Math.abs(Math.sin(i * 74)) * 0.79;
          disk(
            s * ((l.width * 0.27) / l.unit - age * u * 16),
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
