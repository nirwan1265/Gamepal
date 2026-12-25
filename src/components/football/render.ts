import { recovery } from '../../games/football/aerial';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { footwork, smooth } from '../../games/football/skills';
import { divePose } from '../../games/football/keeping';
import pitch from '../../games/football/pitch.json';
import { layout, projectX, perspectiveAt } from './camera';
import { enteringPlayers, entranceDuration } from './entrance';
import { type Cast, victoryPose } from '../../character/tableCast';
import { type Look } from '../../character/catalog';
import { program, athlete, vertex, fragment, spriteBatch, spriteVertex } from '../sports/athletes';
import {
  rules,
  netStretch,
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
 // Card sprites use an opaque rectangular face with a dark edge.
 if(color.a>1.5){
   float edge=smoothstep(.78,.92,max(abs(coord.x),abs(coord.y)));
   gl_FragColor=vec4(mix(color.rgb,vec3(.16,.11,.08),edge),1.); return;
 }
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

export function scene(gl: GL, look: Look, kit: keyof typeof kits, cast: Cast) {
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
    airborneTilt = people.loc('airborneTilt'),
    savePose = people.loc('savePose'),
    boots = people.loc('footwork'),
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
    if (i !== rules.striker) {
      const member = cast[i];
      return athlete(gl, member.look, true, undefined, keeper ? clothes.shirt : bib.color);
    }
    return athlete(
      gl,
      {
        ...look,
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
      reduced = false,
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
      const net = g.net;
      if (net && !reduced) {
        // Match the painted 20 x 8 mesh. Flush each family separately
        // to keep within the shared 224-sprite buffer.
        const node = (i: number, j: number) => {
          const z = rules.post * (i / 10 - 1), y = rules.bar * j / 8;
          const distance = Math.hypot(z - b.z, y - net.height);
          const pin = Math.min(1, i, 20 - i, j, 8 - j);
          const x = Math.sign(b.x) * (rules.half + 2 + pin * netStretch(net, distance));
          return { x: sx(x, z), y: sy(z, y) };
        };
        const alpha = 0.86 * Math.max(0, 1 - net.age);
        for (const vertical of [true, false]) {
          for (let i = 0; i < (vertical ? 21 : 20); i++) {
            for (let j = 0; j < (vertical ? 8 : 9); j++) {
              const a = node(i, j), c = vertical ? node(i, j + 1) : node(i + 1, j);
              const dx = c.x - a.x, dy = c.y - a.y;
              disk(a.x + dx / 2, a.y + dy / 2, Math.hypot(dx, dy) * 0.68, 0.031,
                0.84, 0.98, 1, alpha, Math.atan2(dy, dx));
            }
          }
          flush(l);
        }
      }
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
      if (g.phase === 'throwIn' || g.phase === 'freeKick' || g.phase === 'corner' || g.phase === 'penalty') {
        const x = sx(b.x, b.z),
          y = sy(b.z);
        disk(x, y, 0.75, 0.32, 1, 0.87, 0.16, 1);
        disk(x, y, 0.63, 0.24, 0.08, 0.18, 0.09, 0.9);
      }
      if (g.phase === 'freeKick' && g.owner === g.selected && !g.charging) {
        const yaw = g.players[g.owner].yaw;
        for (let i = 1; i <= 5; i++) {
          const d = 0.7 + 0.54 * i;
          const z = b.z + d * Math.cos(yaw);
          disk(sx(b.x + d * Math.sin(yaw), z), sy(z), 0.15, 0.095, 1, 0.95, 0.55, 1 - i * 0.12);
        }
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
        const shot = g.frenzy.timers[0][2] ? 'Normal' : (preview ?? power(g));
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
        const cheer = g.phase === 'goal' && p.side !== g.kickoff && !p.bench && p.id !== rules.striker
          ? victoryPose(cast[p.id].id, rules.celebration - g.delay) : null;
        const m = models[p.id],
          run = Math.min(1, Math.hypot(p.vx, p.vz) / 5);
        const stride = Math.sin(p.stride) * run;
        const { reach, lean: dive, land, crouch } = divePose(p.dive);
        const lead = p.diveSide * (p.side ? 1 : -1);
        const move = p.id === g.owner ? g.skill : null;
        const t = move ? move.age / move.duration : 0;
        const weight = move ? footwork(move) : null;
        const plant = weight?.plant ?? 0;
        const lean =
          move && weight
            ? move.side *
              (plant * (move.kind === 'feint' ? 0.47 : 0.17) - 0.24 * weight.cut * (1 - weight.exit))
            : 0;
        const push = weight ? weight.cut * (1 - weight.exit) : 0;
        const wide =
          g.flight?.meg?.marker === p.id ? 1 - smooth(0.6, 2.15, Math.hypot(p.x - b.x, p.z - b.z)) : 0;
        gl.uniform4f(
          boots,
          move?.kind === 'stepOver' ? move.side * smooth(0, 0.5, t) : 0,
          lean,
          move?.kind === 'roll' ? move.side * smooth(0, 0.63, t) : 0,
          wide + 0.75 * push,
        );
        // Wind up before contact, then lower the hips and recover on landing.
        const finish = g.corner?.challenge?.id === p.id ? g.corner.challenge : g.attempt?.id === p.id ? g.attempt : g.finish?.id === p.id ? g.finish : null;
        const elapsed = finish
          ? g.time - finish.contact + (g.phase === 'goal' ? rules.celebration - g.delay : 0)
          : 0;
        const progress = finish ? elapsed / recovery[finish.kind] : 0;
        const air =
          finish && finish.kind !== 'First-time shot'
            ? smooth(-0.23, 0, elapsed) * (1 - smooth(0.15, 1, progress))
            : 0;
        const drop =
          finish && finish.kind !== 'First-time shot'
            ? smooth(0, 0.5, progress) * (1 - smooth(0.55, 1, progress))
            : 0;
        const bicycle = finish?.kind === 'Bicycle kick' ? air : 0;
        const header = finish?.kind === 'Header' ? air : 0;
        const flying = finish?.kind === 'Diving header' ? air : 0;
        const volley = finish?.kind === 'Volley' ? air : 0;
        const prone = finish?.kind === 'Diving header' || finish?.kind === 'Bicycle kick';
        const curse = p.affliction;
        const pulse = curse ? Math.sin(Math.PI * curse.left / curse.duration) : 0;
        const slip = curse?.item === 'Banana' || curse?.item === 'Buffalo' ? pulse : 0;
        const floating = curse?.item === 'Bubble' ? pulse : 0;
        const giant = p.boost?.item === 'Giant' ? Math.min(1, 6 * p.boost.left, 6 * (3 - p.boost.left)) : 0;
        gl.uniform1f(airborneTilt, 1.32 * flying - 1.71 * bicycle - slip * 1.36);
        const natural =
            (1 - air) * (1 - dive) * (1 - wide) * (move ? 1 - smooth(0, 0.15, t) + smooth(0.48, 0.79, t) : 1),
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
        const yaw = p.yaw - lean * 0.86;
        const gather = p.gloves && g.owner === p.id;
        const ready =
          p.keeper && !p.dive && f?.kind === 'shot' && g.players[g.last].side !== p.side
            ? 1 - smooth(0.8, 4.7, Math.hypot(p.x - b.x, p.z - b.z))
            : 0;
        const hands = gather ? 1 : Math.max(ready, smooth(0, 0.23, p.gloves));
        const contactHeight = gather || ready ? b.y : p.diveHeight * rules.bar;
        const scoop = hands * (1 - smooth(0.3, 1.12, contactHeight));
        const extend = Math.max(reach, dive * 0.73);
        const throwing = g.phase === 'throwIn' && p.id === g.owner;
        const throwPhase = throwing ? 1 : (p.throwTime ?? 0) / rules.throwRecovery;
        if (throwPhase) gl.uniform4f(technique, 0.77 * throwPhase, 0.82 * throwPhase, 0, 0);
        else gl.uniform4f(technique, 0.66 * hands, 0.72 * extend, 0, 0);
        gl.uniform4f(
          savePose,
          -lead * (dive * (1.52 - 0.72 * p.diveHeight) + 0.72 * p.diveHeight * land),
          reach,
          lead,
          p.keeper ? 1 : 0,
        );
        gl.uniform1f(feetFirst, slide);
        const tunnelScale = entering ? 1 - Math.max(0, -rules.width - p.z) * 0.22 : 1;
        gl.uniform1f(perspective, 1.04 * size(p.z) * tunnelScale * (curse?.item === 'Chicken' ? 0.02 : 1 + giant * 0.55));
        gl.uniform4f(
          place,
          sx(p.x, p.z),
          sy(p.z) +
            1.15 * floating - 0.52 * slip + (cheer?.hop ?? 0) + bounce * natural +
            (0.04 + 0.6 * p.diveHeight) * reach -
            0.33 * land +
            0.34 * header +
            0.58 * bicycle +
            0.27 * flying +
            0.05 * volley -
            (prone ? 0.45 : 0.09) * drop,
          yaw + (cheer?.turn ?? 0),
          (-p.z / rules.width) * 0.71,
        );
        gl.uniform4f(
          pose,
          stride * 0.75 * natural * (1 - kick) * (1 - contact),
          0.52 * header + 0.42 * flying,
          (cheer?.lean ?? 0) + 0.29 * header -
            0.26 * volley +
            (0.025 + 0.15 * run) * (1 - contact) -
            1.02 * slide +
            0.26 * poke -
            0.12 * kick +
            0.17 * brace +
            0.2 * plant +
            0.38 * scoop,
          0.8 * flying,
        );
        const running = run * (1 - kick) * natural * (1 - contact);
        gl.uniform2f(gait, Math.cos(p.stride) * running, running);
        gl.uniform4f(
          landing,
          sitting
            ? -1.48
            : -0.3 * drop - 0.5 * crouch - 0.34 * plant - 0.72 * scoop - 0.31 * poke - 0.34 * brace,
          sitting
            ? 1.48
            : 0.7 * drop +
                0.22 * dive +
                0.96 * crouch +
                0.57 * plant +
                1.3 * scoop +
                0.52 * poke +
                0.68 * brace,
          sitting
            ? 0.7
            : 1.32 * slide * slide +
                0.12 * poke +
                0.09 * brace +
                0.21 * crouch +
                0.16 * plant +
                0.14 * push +
                0.58 * scoop +
                (p.followThrough || finish ? 0 : 0.54 * Math.min(1, p.stun * 4)),
          0.18 + 0.44 * dive,
        );
        const instep = g.last === p.id && f?.meg ? 0.73 : 1.13;
        gl.uniform2f(kickRoll, 1.94 * volley + 0.89 * bicycle + instep * kick + 1.16 * poke, 0);
        const spread = celebration
          ? 2.3
          : p.keeper
            ? 0.54 - 0.68 * extend
            : 0.1 + 0.65 * kick + 0.54 * contact + 0.28 * brace + 0.65 * plant + 0.32 * push;
        if (throwPhase) {
          const swing = -0.2 - 2.62 * smooth(0, 1, throwPhase);
          gl.uniform4f(arms, swing, swing, 0.6 * throwPhase, 0.08);
        } else if (sitting) gl.uniform4f(arms, -0.34, -0.34, 1.04, 0.04);
        else if (air)
          gl.uniform4f(
            arms,
            -0.2 - 1.94 * flying + 0.48 * volley,
            -0.2 - 1.89 * flying - 0.78 * volley,
            0.53 - 0.38 * flying,
            spread + 0.84 * (air - flying),
          );
        else if (p.dive) {
          const glove = -0.2 - 2.61 * extend;
          const support = -0.2 - 2.17 * extend;
          gl.uniform4f(
            arms,
            lead > 0 ? glove : support,
            lead > 0 ? support : glove,
            0.53 - 0.45 * extend,
            spread,
          );
        } else if (hands) {
          const glove = -0.2 - hands * Math.min(2.48, 0.18 + 0.78 * contactHeight);
          gl.uniform4f(arms, glove, glove, 0.53 + (gather ? 0.29 : -0.36) * hands, 0.54 * (1 - hands));
        } else gl.uniform4f(arms, -0.2 + lean, -0.2 - lean, 0.53, spread);
        if (slip || floating) gl.uniform4f(arms, -2.1 * pulse, -1.6 * pulse, 0.35, 0.95);
        if (cheer) gl.uniform4f(arms, cheer.left, cheer.right, cheer.bend, cheer.spread);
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
          if (p.fouls % 2 === 1 || p.bench === 'leaving' || p.bench === 'seated') {
            disk(x + 0.42 * h, y + 3.14 * h, 0.19 * h, 0.27 * h, 1, 0.83, 0.1, 2, -0.12);
          }
          if (p.affliction?.item === 'Bubble') {
            const rise = 1.15 * Math.sin(Math.PI * p.affliction.left / p.affliction.duration);
            disk(x, y + rise + 1.34 * h, 1.5 * h, 1.5 * h, 0.31, 0.9, 1, 0.36);
            disk(x - 0.54 * h, y + rise + 2.33 * h, 0.36, 0.12, 1, 1, 1, 0.9, 0.54);
          }
          if (p.boost && !reduced) {
            for (let i = 0; i < 7; i++) {
              const u = (g.time * 3 + i / 7) % 1;
              const angle = 6.28 * u;
              const fast = p.boost.item === 'Rocket' || p.boost.item === 'Momo';
              const tx = fast ? -p.vx * u * 0.2 : Math.cos(angle);
              const ty = fast ? p.vz * u * 0.12 : u * 2.7;
              disk(x + tx, y + ty + 0.15, 0.22 - u * 0.12, 0.11, 1, 0.55 + 0.44 * u, fast ? 0.1 : 1, 1 - u);
            }
          }
          if (p.frozen && p.affliction?.item === 'Frozen Pass') {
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
      const ghost = f?.item === 'Ghost Ball' && f.age > f.duration * 0.2 && f.age < f.duration * 0.8;
      if (f && !ghost) {
        const color = f.item === 'Frozen Pass' ? '#68eeff' : f.item === 'Kite' ? '#ffd43a' : spikes[f.shot].color;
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
          if (f.item === 'Illusion') {
            const spread = 3.2 * Math.sin(Math.PI * f.age / f.duration);
            ball(b.x, b.z + spread, 1);
            ball(b.x, b.z - spread, 1);
          } else ball(b.x, z, 0.84);
        }
      }
      const x = sx(b.x, b.z),
        y = sy(b.z, b.y);
      if (f?.shot === 'Shadow' && f.age / f.duration < 0.76) {
        disk(x, y - 0.2, 0.59, 0.26, 0.14, 0.03, 0.26, 0.98);
        disk(x, y - 0.2, 0.38, 0.14, 0.78, 0.38, 1, 0.9);
      } else if (!ghost) {
        ball(b.x, b.z, 1);
      }
      if (net && !reduced) {
        for (let i = 1; i <= 84; i++) {
          const age = net.age,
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
