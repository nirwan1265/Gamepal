import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { buildModel, type Bib } from '../../character/model';
import type { Look } from '../../character/catalog';

export const vertex = `
attribute vec3 aPos, aN;
attribute vec4 aColor;
attribute float part;
uniform float perspective, handHeat, feetFirst;
// Football only. Signed stepover phase, shoulder roll, sole roll and stance.
uniform vec4 footwork;
// Body roll, reach, leading hand and glove mask.
uniform vec4 savePose;
uniform float airborneTilt;
uniform vec2 kickRoll, gait;
// Hand convergence, reach, extra right elbow flexion and right-hand reach.
uniform vec4 technique;
uniform vec4 place, pose, arms, landing, screen;
varying vec3 N,C;
varying float shine;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  vec3 p=aPos,n=aN;
  float side=sign(part), walk=pose.x*side, leap=pose.y, tilt=pose.z;
  float down=pose.w;
  bool head=part==10.;
  bool arm=!head && abs(part)>3.;
  if(head && feetFirst>0.){
    // Keep the eyes on the ball as the shoulders drop behind the hips.
    mat2 tuck=rot(.76*feetFirst);
    p.yz=tuck*(p.yz-vec2(3.35,0.))+vec2(3.35,0.);
    n.yz=tuck*n.yz;
  }
  if(head && down>0.){
    // Lift the chin to watch the ball as the chest rotates towards the floor.
    mat2 neck=rot(-1.24*down);
    p.yz=neck*(p.yz-vec2(3.35,0.))+vec2(3.35,0.);
    n.yz=neck*n.yz;
  }
  if(part!=0. && !head){
    vec3 pivot=vec3(part-side*(arm?3.:1.),arm?2.96:1.65,0.);
    // The heel lifts on the recovery stroke, independently of the thigh swing.
    float knee=.10*gait.y+1.24*max(0.,gait.x*side)+.36*max(0.,-walk);
    float angle=arm?(side>0.?arms.x:arms.y)+walk*.45: -walk-.15*gait.y+leap*(.24*side-.14)+landing.x+side*.13*down;
    float bend=arm?-.55*abs(walk)-arms.z: knee+leap*1.61+landing.y*(1.+side*.19);
    if(arm && side<0.)bend-=technique.z;
    if(!arm && side>0.)angle-=kickRoll.x;
    if(feetFirst>0.){
      // Extend the leading boot, fold the trailing knee and brace with one arm.
      float target=arm?(side>0.?1.48:.12):(side>0.?-1.48:-2.44);
      float flex=arm?(side>0.?-.32:-.8):(side>0.?.03:1.83);
      angle=mix(angle,target,feetFirst);
      bend=mix(bend,flex,feetFirst);
    }
    float spreadAngle=side*(arm?arms.w:.14);
    if (!arm) {
      // Flex the hip and knee, arc the boot up and around the ball,
      // then plant it outside. A sole drag crosses in the opposite direction.
      float sweep=abs(footwork.x), drag=abs(footwork.z);
      float lift=side*footwork.x<0.?sin(3.14159*sweep):0.;
      float sole=side*footwork.z<0.?sin(3.14159*drag):0.;
      angle-=1.53*lift+1.34*sole;
      bend+=.77*lift+.45*sole;
      spreadAngle+=lift*(2.5*sweep-1.32)+sole*(.65-2.*drag)+side*.34*footwork.w;
      if(savePose.x!=0.){
        float trail=side*savePose.z>0.?1.:0.;
        angle+=savePose.y*(.25-.66*trail);
        bend+=savePose.y*(.15+.85*trail);
        spreadAngle+=side*savePose.y*.22;
      }
    }
    float joint=arm?2.31:.95;
    mat2 hinge=rot(bend*(1.-smoothstep(joint-.14,joint+.14,p.y)));
    p.yz=hinge*(p.yz-vec2(joint,0.))+vec2(joint,0.);
    n.yz=hinge*n.yz;
    p-=pivot;
    if(arm) p.y*=1.+.21*down;
    mat2 swing=rot(angle);
    p.yz=swing*p.yz;
    n.yz=swing*n.yz;
    mat2 spread=rot(spreadAngle);
    p.xy=spread*p.xy;n.xy=spread*n.xy;
    if(arm){
      float grip=smoothstep(0.,1.,(2.96-aPos.y)/1.43);
      p.x-=side*technique.x*(abs(pivot.x)+.115)*grip;
      p.yz*=1.+technique.y+(side<0.?technique.w:0.);
    }
    p+=pivot;
  }
  if(arm||head||part==0.){
    if(footwork.y!=0.){
      mat2 fake=rot(footwork.y);
      p.xy=fake*(p.xy-vec2(0.,1.65))+vec2(0.,1.65);
      n.xy=fake*n.xy;
    }
    mat2 body=rot(tilt);
    p.yz=body*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
    n.yz=body*n.yz;
  }
  if(airborneTilt!=0.){
    mat2 turn=rot(airborneTilt);
    p.yz=turn*(p.yz-vec2(1.65,0.))+vec2(1.65,0.);
    n.yz=turn*n.yz;
  }
  p.y-=landing.z;
  // Roll from the planted hip while the chest stays open toward the shot.
  if(savePose.x!=0.){
    mat2 reach=rot(savePose.x);
    p.xy=reach*(p.xy-vec2(0.,1.65))+vec2(0.,1.65);
    n.xy=reach*n.xy;
  }
  p.xz=rot(-place.z)*p.xz;
  n.xz=rot(-place.z)*n.xz;
  p.xy=rot(kickRoll.y)*p.xy; n.xy=rot(kickRoll.y)*n.xy;
  // Foreshorten dives along the court's depth axis.
  p.y-=landing.w*p.z;
  vec2 world=p.xy*.426*perspective+place.xy;
  gl_Position=vec4(world*screen.xy+screen.zw,place.w-p.z*.026,1.);
  N=n; C=aColor.rgb; shine=aColor.a;
  if(arm && savePose.w>0.) C=mix(C,vec3(.9,1.,.98),1.-smoothstep(1.63,1.76,aPos.y));
  if(arm && handHeat>0.) C=mix(C,vec3(1.7,.34,.025),handHeat*(1.-smoothstep(1.62,1.94,aPos.y)));
}`;
export { characterLight as fragment } from '../../character/lighting';
export const spriteVertex = `
attribute vec2 aPos, uv;
attribute vec4 tint;
uniform vec4 screen;
varying vec2 coord;
varying vec4 color;
void main(){
  gl_Position=vec4(aPos*screen.xy+screen.zw,0.,1.);
  coord=uv;color=tint;
}`;
export function program(gl: GL, vert: string, frag: string) {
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
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr) ?? 'Sports shader');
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
    use: ({ unit, width, height, ground }: { unit: number; width: number; height: number; ground: number }) => {
      gl.useProgram(pr);
      gl.uniform4f(screen, (2 * unit) / width, (2 * unit) / height, 0, 1 - (2 * ground) / height);
    },
  };
}

// Compile each athlete once. The existing vertex slot for eyelids carries a signed
// joint and pivot in the match shader. Gameplay reach is independent of cosmetics.
export function athlete(gl: GL, look: Look, compact = false, bib?: Bib, teamBand?: string, foldedLegs = false, dealer?: 'card' | 'idle' | 'drink') {
  const m = buildModel(look, compact, bib, dealer, teamBand, foldedLegs);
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

export function spriteBatch(gl: GL, sprites: ReturnType<typeof program>) {
  const quads = [sprites.attr('aPos', 2, 8, 0), sprites.attr('uv', 2, 8, 2), sprites.attr('tint', 4, 8, 4)];
  const batch = gl.createBuffer();
  const data = new Float32Array(48 * 224);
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
  function flush(layout: Parameters<typeof sprites.use>[0]) {
    gl.disable(gl.DEPTH_TEST);
    sprites.use(layout);
    gl.bindBuffer(gl.ARRAY_BUFFER, batch);
    gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.DYNAMIC_DRAW);
    for (const bind of quads) bind();
    gl.drawArrays(gl.TRIANGLES, 0, n / 8);
    n = 0;
  }
  return { disk, flush, batch };
}
