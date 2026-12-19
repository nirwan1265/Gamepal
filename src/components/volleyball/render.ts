import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { divePose } from '../../games/volleyball/dive';
import { buildModel } from '../../character/model';
import { presets, type Look } from '../../character/catalog';
import {
  court,
  intercept,
  interceptZ,
  sample,
  servePath,
  spikeTarget,
  spikePath,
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
const vertex = `
attribute vec3 aPos, aN, aColor;
attribute float part;
uniform float perspective;
uniform vec4 place, pose, arms, landing, screen;
varying vec3 N,C;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec3 p=aPos,n=aN;
  float side=sign(part), walk=pose.x*side, leap=pose.y, tilt=pose.z;
  float down=pose.w;
  bool head=part==10.;
  bool arm=!head && abs(part)>3.;
  if(head && down>0.){
    // Lift the chin to watch the ball as the chest rotates towards the floor.
    mat2 neck=rot(-1.24*down);
    p.yz=neck*(p.yz-vec2(3.35,0.))+vec2(3.35,0.);
    n.yz=neck*n.yz;
  }
  if(part!=0. && !head){
    vec3 pivot=vec3(part-side*(arm?3.:1.),arm?2.96:1.65,0.);
    float angle=arm?(side>0.?arms.x:arms.y)+walk*.45: -walk+.4*leap*side+landing.x+side*.13*down;
    float bend=arm?-.55*abs(walk)-arms.z: .74*max(0.,walk)+leap*.52+landing.y*(1.+side*.19);
    float joint=arm?2.31:.95;
    mat2 hinge=rot(bend*(1.-smoothstep(joint-.14,joint+.14,p.y)));
    p.yz=hinge*(p.yz-vec2(joint,0.))+vec2(joint,0.);
    n.yz=hinge*n.yz;
    p-=pivot;
    if(arm) p.y*=1.+.21*down;
    mat2 swing=rot(angle);
    p.yz=swing*p.yz;
    n.yz=swing*n.yz;
    mat2 spread=rot(side*(arm?arms.w:.14));
    p.xy=spread*p.xy;n.xy=spread*n.xy;
    p+=pivot;
  }
  if(arm||head||part==0.){
    mat2 body=rot(tilt);
    p.yz=body*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
    n.yz=body*n.yz;
  }
  p.y-=landing.z;
  p.xz=rot(-place.z)*p.xz;
  n.xz=rot(-place.z)*n.xz;
  // Foreshorten dives along the court's depth axis.
  p.y-=landing.w*p.z;
  vec2 world=p.xy*.426*perspective+place.xy;
  gl_Position=vec4(world*screen.xy+screen.zw,place.w-p.z*.026,1.);
  N=n; C=aColor;
}`;
const fragment = `
precision mediump float;
varying vec3 N,C;
void main(){
 vec3 n=normalize(N);
 float l=dot(n,normalize(vec3(.42,.72,.65)));
 vec3 lit=C*(vec3(.54,.5,.67)+.6*smoothstep(-.56,.8,l));
 lit+=.16*pow(max(dot(n,normalize(vec3(.4,.64,1.))),0.),23.);
 lit+=vec3(.6,.42,.24)*max(n.y,0.)*pow(1.-max(0.,n.z),2.);
 gl_FragColor=vec4(lit,1.);
}`;
const spriteVertex = `
attribute vec2 aPos, uv;
attribute vec4 tint;
uniform vec4 screen;
varying vec2 coord;
varying vec4 color;
void main(){
  gl_Position=vec4(aPos*screen.xy+screen.zw,0.,1.);
  coord=uv;color=tint;
}`;
const spriteFragment = `
precision mediump float;
varying vec2 coord;
varying vec4 color;
void main(){
  float r=length(coord);
  if(r>1.)discard;
  if(color.a<0.){
    // Curved panel seams on a spinning sphere.
    float a=atan(coord.y,coord.x)+r*.98;
    float u=fract(a*.477465+.5);
    vec3 c=u<.5?vec3(.99,.74,.055):vec3(.96,1.,1.);
    if(a>1.05&&a<3.14 && u<.5)c=vec3(.09,.47,.99);
    if(min(abs(u-.5),min(u,1.-u))*r<.014||r>.88)c=vec3(.09,.08,.25);
    if(color.r>0.) c=mix(c,vec3(1.,.36,.03),.72)+vec3(.42,.24,.01)*(1.-r);
    gl_FragColor=vec4(c*(1.14-.32*r*r),-color.a);
  }else gl_FragColor=color;
}`;

function program(gl: GL, vert: string, frag: string) {
  const pr = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(pr, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr) ?? 'Volleyball shader');
  const loc = (name: string) => gl.getUniformLocation(pr, name);
  const screen = loc('screen');
  const attr = (name: string, n: number, stride: number, offset: number) => {
    const id = gl.getAttribLocation(pr, name);
    return () => {
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id, n, gl.FLOAT, false, 4 * stride, 4 * offset);
    };
  };
  return {
    pr,
    loc,
    attr,
    use: ({ unit, width, height, ground }: Layout) => {
      gl.useProgram(pr);
      gl.uniform4f(screen, (2 * unit) / width, (2 * unit) / height, 0, 1 - (2 * ground) / height);
    },
  };
}

// Compile each athlete once. The existing vertex slot for eyelids carries a signed
// joint and pivot in the match shader. Gameplay reach is independent of cosmetics.
function athlete(gl: GL, look: Look) {
  const m = buildModel(look);
  const data = new Float32Array(m.vertices);
  for (let i = 10; i < data.length; i += 11) data[i] = i >= m.headStart * 11 ? 10 : 0;
  for (const limb of m.limbs) {
    const code = limb.pivot + limb.side * (limb.arm ? 3 : 1);
    for (let i = limb.first; i < limb.end; i++) data[i * 11 + 10] = code;
  }
  const buffer = gl.createBuffer(),
    elements = gl.createBuffer();
  const count = m.indices.length;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.indices), gl.STATIC_DRAW);
  return { buffer, elements, count };
}

export function createScene(gl: GL, look: Look, size: Match['size']) {
  const people = program(gl, vertex, fragment),
    sprites = program(gl, spriteVertex, spriteFragment);
  const perspective = people.loc('perspective'),
    place = people.loc('place'),
    landing = people.loc('landing'),
    pose = people.loc('pose'),
    arms = people.loc('arms');
  const limbs = [
    people.attr('aPos', 3, 11, 0),
    people.attr('aN', 3, 11, 3),
    people.attr('aColor', 3, 11, 6),
    people.attr('part', 1, 11, 10),
  ];
  const quads = [sprites.attr('aPos', 2, 8, 0), sprites.attr('uv', 2, 8, 2), sprites.attr('tint', 4, 8, 4)];
  const blue = [look, presets[look.frame === 'Female' ? 6 : 4].look, presets[10].look];
  const red = [presets[8].look, presets[2].look, presets[5].look];
  const models = [...blue.slice(0, size), ...red.slice(0, size)].map((l, i) =>
    athlete(gl, {
      ...l,
      outfit: 'Jersey',
      height: 170,
      fabric: i < size ? '#136afa' : '#ed294e',
      trim: i % 2 ? '#ffffff' : '#ffde36',
    }),
  );
  const batch = gl.createBuffer();
  const data = new Float32Array(48 * 128);
  const corners = [-1, -1, 1, -1, 1, 1, 1, 1, -1, 1, -1, -1];
  let n = 0;
  function disk(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    g: number,
    b: number,
    a: number,
    angle = 0,
  ) {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    for (let i = 0; i < 12; i += 2) {
      const u = corners[i],
        v = corners[i + 1];
      data[n++] = x + u * w * c - v * h * s;
      data[n++] = y + v * h * c + u * w * s;
      data[n++] = u;
      data[n++] = v;
      data[n++] = r;
      data[n++] = g;
      data[n++] = b;
      data[n++] = a;
    }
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
  function flush(layout: Layout) {
    gl.disable(gl.DEPTH_TEST);
    sprites.use(layout);
    gl.bindBuffer(gl.ARRAY_BUFFER, batch);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.DYNAMIC_DRAW);
    for (const bind of quads) bind();
    gl.drawArrays(gl.TRIANGLES, 0, n / 8);
    n = 0;
  }
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    draw(g: Match, l: Layout) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const b = g.ball,
        ready = g.phase === 'serve',
        live = g.phase === 'live';
      // Match the trapezoid drawn by Valley, including the sloping sidelines.
      const row = (z: number) => (-z * (z < 0 ? l.back : l.front)) / (court.depth * l.unit);
      const column = (x: number, z: number) => x * (1 - (0.15 * row(z) * l.unit) / l.front);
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
          disk(x, y, 0.63, 0.137, 1, 0.97, 0.7, 1);
          disk(x, y, 0.55, 0.105, 0.09, 0.29, 0.97, 1);
          disk(x, y, 0.45, 0.083, 0.09, 0.08, 0.36, 0.84);
        }
      }
      const submerged = g.pending?.kind === 'Shadow' && g.flight >= court.sink;
      const thunderAim = g.pending?.kind === 'Thunder' ? g.pending : null;
      if (!thunderAim && !submerged) disk(column(b.x, b.z), row(b.z), 0.27, 0.072, 0.24, 0.08, 0.17, 0.38);
      const aiming = live && g.aiming && g.aiming.held >= 0.12 ? g.aiming : null;
      if (aiming || (ready && !g.server) || (live && !g.side && g.receiver === 0)) {
        const z = aiming ? aiming.z : ready ? g.aimZ : interceptZ(g);
        const x = column(
            aiming ? spikeTarget(aiming.preview ?? g.spike, aiming.x) : ready ? g.aim : intercept(g),
            z,
          ),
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
          leap = p.y / court.jump;
        const wind = Math.min(1, p.swing * 5);
        const shot = p.swing
          ? p.pose
          : p.intent === 'spike'
            ? 'Spike'
            : p.intent === 'pass'
              ? g.touches === 1
                ? 'Set'
                : 'Bump'
              : 'Ready';
        const hasBall = (ready || g.phase === 'toss') && g.server * size === i;
        let left = -0.28,
          right = -0.28,
          bend = 0.58,
          wide = 0.1,
          lean = 0.068;
        const stretch = p.swing ? wind : 1;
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
        } else if (shot === 'Set' || shot === 'Block' || (leap > 0.1 && shot === 'Ready' && !hasBall)) {
          left = right = -2.72 * Math.max(leap, stretch);
          bend = 0.48;
          wide = 0.1;
          lean = -0.09;
        } else if (shot === 'Spike' || shot === 'Jump serve' || shot === 'Float' || hasBall) {
          left = -1;
          right = p.swing ? -1.4 * wind : -3.18;
          bend = p.swing ? 0.09 : 0.49;
          lean = p.swing ? 0.26 : -0.15;
        } else if (shot === 'Bump' || shot === 'Return' || shot === 'Dig') {
          left = right = -1.28 * stretch;
          bend = 0.23;
          wide = -0.27;
          lean = 0.24;
        }
        const running = Math.min(1, Math.hypot(p.vx, p.vz) / court.speed) * (1 - leap) * (1 - dive);
        const stride = Math.sin(p.stride) * running;
        const bounce = 0.045 * Math.abs(stride) + 0.016 * Math.sin(g.time * 3 + i);
        const facing = d * (0.79 + 0.09 * p.vz);
        const turn = Math.atan2(p.direction, p.diveZ) - facing;
        const yaw = facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dive * 1.5);
        gl.uniform4f(
          landing,
          motion?.thigh ?? 0,
          motion?.knee ?? 0,
          motion?.drop ?? 0,
          (dive * Math.abs(p.diveZ) * (p.diveZ < 0 ? l.back : l.front)) / (court.depth * l.unit),
        );
        gl.uniform1f(perspective, column(1, p.z));
        gl.uniform4f(
          place,
          column(p.x, p.z),
          p.y * column(1, p.z) + row(p.z) + bounce,
          yaw,
          -0.16 * p.z + i * 0.003,
        );
        gl.uniform4f(pose, stride * 0.73, leap, lean, dive);
        gl.uniform4f(arms, left, right, bend, wide);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.elements);
        for (const bind of limbs) bind();
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
      if (aiming || ((ready || g.phase === 'toss') && !g.server)) {
        const path = aiming ? spikePath(g) : servePath(g, g.phase === 'toss');
        const preview = aiming?.preview ?? g.spike;
        for (let i = 1; i <= 32; i++) {
          if (aiming && (preview === 'Shadow' || preview === 'Thunder')) {
            const u = i / 32;
            const z = b.z + u * (aiming.z - b.z);
            if (preview === 'Shadow')
              disk(column(b.x + u * (path.target - b.x), z), row(z), 0.07, 0.04, 0.23, 0.07, 0.35, 0.8);
            else disk(column(b.x, b.z), row(b.z) + b.y * column(1, b.z) + u * 5, 0.045, 0.045, 1, 0.91, 0.2, 1);
            continue;
          }
          const { x, y, z } = sample(path, (i / 32) * path.duration);
          const r = i % 4 === 0 ? 0.089 : 0.061;
          disk(column(x, z), y * column(1, z) + row(z), r + 0.029, r + 0.029, 0.13, 0.08, 0.31, 0.77);
          disk(column(x, z), y * column(1, z) + row(z), r, r, 1, 1, 0.81, 1);
        }
      }
      const r = court.radius;
      const sx = column;
      const sy = (y: number, z: number) => y * column(1, z) + row(z);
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
      } else if (submerged) {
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
      } else if (live && g.shot === 'Thunder') {
        const x = sx(b.x, b.z),
          y = sy(b.y, b.z);
        lightning(x, y, g.flight);
        disk(x, y, r + 0.22, r + 0.22, 0.4, 0.7, 1, 0.32);
        disk(x, y, r + 0.09, r + 0.09, 1, 0.91, 0.19, 1);
      } else if (live && g.shot !== 'Normal') {
        // Trace the actual trajectory backwards, including the curve of a banana spike.
        const magic = g.shot === 'Magic';
        const frost = g.shot === 'Frost';
        const tint =
          g.shot === 'Shadow'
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
          disk(sx(illusionX(b.x, g.flight), z), sy(b.y, z), r, r, 0, 0, 0, -0.83, -g.flight * b.vx);
        }
        if (g.frozen !== null) {
          const p = g.players[g.frozen];
          const x = sx(p.x, p.z),
            y = sy(p.y, p.z);
          disk(x, y, 0.64, 0.13, 0.36, 0.98, 1, 0.85);
          disk(x, y + 0.92, 0.64, 1.14, 0.32, 0.9, 1, 0.48);
          for (let i = 0; i < 3; i++) disk(x, y + 2.24, 0.25, 0.036, 0.85, 1, 1, 1, (Math.PI * i) / 3);
        }
      } else if (live) {
        for (let i = 8; i > 0; i--) {
          const t = i * 0.014;
          if (t > g.flight) continue;
          const { x, y, z } = sample(b, -t);
          const r = 0.24 - i * 0.024;
          disk(
            column(x, z),
            y * column(1, z) + row(z),
            r,
            r,
            1,
            g.hit === 'Spike' ? 0.54 : 0.92,
            0.22,
            0.53 - i * 0.056,
          );
        }
      }
      if (!submerged) {
        disk(column(b.x, b.z), b.y * column(1, b.z) + row(b.z), r + 0.036, r + 0.036, 1, 1, 1, 1);
        disk(
          column(b.x, b.z),
          b.y * column(1, b.z) + row(b.z),
          r,
          r,
          fire ? 1 : 0,
          0,
          0,
          -1,
          live ? g.flight * (b.vx || 9) : 0,
        );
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
