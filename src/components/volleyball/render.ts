import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { buildModel } from '../../character/model';
import { presets, type Look } from '../../character/catalog';
import {
  court,
  intercept,
  interceptZ,
  sample,
  servePath,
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
uniform vec4 place, pose, arms, screen;
varying vec3 N,C;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec3 p=aPos,n=aN;
  float side=sign(part), walk=pose.x*side, leap=pose.y, tilt=pose.z;
  float down=pose.w;
  bool arm=abs(part)>3.;
  if(part!=0.){
    vec3 pivot=vec3(part-side*(arm?3.:1.),arm?2.96:1.65,0.);
    float angle=arm?(side>0.?arms.x:arms.y)+walk*.45: -walk+.4*leap*side-down*1.42;
    float bend=arm?-.55*abs(walk)-arms.z: .74*max(0.,walk)+leap*.52;
    float joint=arm?2.31:.95;
    mat2 hinge=rot(bend*(1.-smoothstep(joint-.14,joint+.14,p.y)));
    p.yz=hinge*(p.yz-vec2(joint,0.))+vec2(joint,0.);
    n.yz=hinge*n.yz;
    p-=pivot;
    mat2 swing=rot(angle);
    p.yz=swing*p.yz;
    n.yz=swing*n.yz;
    mat2 spread=rot(side*(arm?arms.w:.14));
    p.xy=spread*p.xy;n.xy=spread*n.xy;
    p+=pivot;
  }
  if(arm||part==0.){
    mat2 body=rot(tilt);
    p.yz=body*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
    n.yz=body*n.yz;
  }
  p.y-=.57*down;
  p.xz=rot(-place.z)*p.xz;
  n.xz=rot(-place.z)*n.xz;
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
    gl_FragColor=vec4(c*(1.14-.32*r*r),1.);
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
  for (let i = 10; i < data.length; i += 11) data[i] = 0;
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

export function createScene(gl: GL, look: Look) {
  const people = program(gl, vertex, fragment),
    sprites = program(gl, spriteVertex, spriteFragment);
  const perspective = people.loc('perspective'),
    place = people.loc('place'),
    pose = people.loc('pose'),
    arms = people.loc('arms');
  const limbs = [
    people.attr('aPos', 3, 11, 0),
    people.attr('aN', 3, 11, 3),
    people.attr('aColor', 3, 11, 6),
    people.attr('part', 1, 11, 10),
  ];
  const quads = [sprites.attr('aPos', 2, 8, 0), sprites.attr('uv', 2, 8, 2), sprites.attr('tint', 4, 8, 4)];
  const models = [look, presets[look.frame === 'Female' ? 6 : 4].look, presets[8].look, presets[2].look].map(
    (l, i) =>
      athlete(gl, {
        ...l,
        outfit: 'Jersey',
        height: 170,
        fabric: i < 2 ? '#136afa' : '#ed294e',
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
      data[n++] = x + u * w;
      data[n++] = y + v * h;
      data[n++] = u * c + v * s;
      data[n++] = v * c - u * s;
      data[n++] = r;
      data[n++] = g;
      data[n++] = b;
      data[n++] = a;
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
        disk(x, y, 0.57 - 0.11 * p.y, 0.102, 0.24, 0.11, 0.23, 0.35);
        if (!i) {
          disk(x, y, 0.63, 0.137, 1, 0.97, 0.7, 1);
          disk(x, y, 0.55, 0.105, 0.09, 0.29, 0.97, 1);
          disk(x, y, 0.45, 0.083, 0.09, 0.08, 0.36, 0.84);
        }
      }
      disk(column(b.x, b.z), row(b.z), 0.27, 0.072, 0.24, 0.08, 0.17, 0.38);
      const aiming = live && g.aiming && g.aiming.held >= 0.12 ? g.aiming : null;
      if (aiming || (ready && !g.server) || (live && !g.side && g.receiver === 0)) {
        const z = aiming ? aiming.z : ready ? g.aimZ : interceptZ(g);
        const x = column(aiming ? aiming.x : ready ? g.aim : intercept(g), z),
          y = row(z);
        const size = 0.49 + 0.07 * Math.sin(g.time * 9);
        disk(x, y, size, 0.141, 0.13, 0.08, 0.31, 0.88);
        disk(x, y, size * 0.91, 0.115, 1, 0.92, 0.13, 1);
        disk(x, y, size * 0.64, 0.068, 0.97, 0.34, 0.05, 1);
      }
      flush(l);
      gl.enable(gl.DEPTH_TEST);
      people.use(l);
      for (let i = 0; i < 4; i++) {
        const p = g.players[i],
          m = models[i];
        const d = i < 2 ? 1 : -1;
        const dive = Math.sin((Math.PI * p.diving) / 0.66),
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
        const hasBall = (ready || g.phase === 'toss') && g.server * 2 === i;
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
        } else if (dive > 0) {
          lean += 1.42 * dive;
          left = right = -3.06 * dive;
          bend = 0;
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
        const yaw = (dive > 0.32 ? p.direction : d) * (0.79 + 0.52 * dive);
        gl.uniform1f(perspective, column(1, p.z));
        gl.uniform4f(
          place,
          column(p.x, p.z),
          p.y * column(1, p.z) + row(p.z) + bounce,
          yaw + 0.09 * p.vz * d,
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
        for (let i = 1; i <= 32; i++) {
          const { x, y, z } = sample(path, (i / 32) * path.duration);
          const r = i % 4 === 0 ? 0.089 : 0.061;
          disk(column(x, z), y * column(1, z) + row(z), r + 0.029, r + 0.029, 0.13, 0.08, 0.31, 0.77);
          disk(column(x, z), y * column(1, z) + row(z), r, r, 1, 1, 0.81, 1);
        }
      }
      if (live) {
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
      const r = court.radius;
      disk(column(b.x, b.z), b.y * column(1, b.z) + row(b.z), r + 0.036, r + 0.036, 1, 1, 1, 1);
      disk(column(b.x, b.z), b.y * column(1, b.z) + row(b.z), r, r, 0, 0, 0, -1, live ? g.flight * b.vx : 0);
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
