import { characterLight } from './lighting';
import type { ExpoWebGLRenderingContext } from 'expo-gl';
import type { Model } from './geometry';

const vertex = `
attribute vec3 position, normal, color;
attribute float gloss, eyelid, armSide;
uniform vec3 hostPose; // elbow bend, right arm reach, wink
attribute vec2 strand;
varying vec2 flow;
uniform vec4 camera; // angle, pitch, center, head level
uniform vec4 view; // width, height, breathing, blink
varying vec3 N, C;
varying float shine;
void main(){
 float a=camera.x, b=camera.y;
 mat3 spin=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
 mat3 pitch=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
 vec3 p=position;
 vec3 n=normal;
 if(hostPose.x>0. && abs(armSide)>.5){
   float bend=hostPose.x + (armSide>0. ? hostPose.y : 0.);
   float a=-bend*(1.-smoothstep(2.16,2.48,p.y));
   mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.yz=turn*(p.yz-vec2(2.32,.08))+vec2(2.32,.08);
   n.yz=turn*n.yz;
 }
 float blink=max(view.w,position.x>0. ? hostPose.z : 0.);
 p.y-=eyelid*(p.y-camera.w+.066)*blink;
 p.y+=view.z*smoothstep(.6,3.3,p.y)-camera.z;
 p=pitch*spin*p;
 gl_Position=vec4(p.xy*2./view.xy,-p.z*.2,1.);
 N=pitch*spin*n;
 C=mix(color, vec3(.135,.073,.112), eyelid*smoothstep(.64,.93,blink));
 shine=gloss;
 flow=strand;
}`;
export type Focus = 'Full' | 'Face' | 'Detail' | 'Wrist';
export function renderer(gl: ExpoWebGLRenderingContext) {
  const program = gl.createProgram()!;
  function compile(type: number, src: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER, vertex);
  compile(gl.FRAGMENT_SHADER, '#define STUDIO\n' + characterLight);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? 'Could not load character shader');
  gl.useProgram(program);
  const buffer = gl.createBuffer(),
    arms = gl.createBuffer(),
    strands = gl.createBuffer(),
    elements = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
  const camera = gl.getUniformLocation(program, 'camera'),
    detail = gl.getUniformLocation(program, 'detail'),
    clock = gl.getUniformLocation(program, 'time'),
    foil = gl.getUniformLocation(program, 'foil'),
    view = gl.getUniformLocation(program, 'view');
  function attribute(name: string, size: number, start: number, stride = 44) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride, start * 4);
  }
  attribute('position', 3, 0);
  attribute('normal', 3, 3);
  attribute('color', 3, 6);
  attribute('gloss', 1, 9);
  attribute('eyelid', 1, 10);
  gl.bindBuffer(gl.ARRAY_BUFFER, strands);
  attribute('strand', 2, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, arms);
  attribute('armSide', 1, 0, 0);
  const hostPose = gl.getUniformLocation(program, 'hostPose');
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const fabric = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, fabric);
  gl.uniform1i(gl.getUniformLocation(program, 'fabric'), 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255,255,255,255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  let count = 0,
    head = 0,
    bodyScale = 1,
    headScale = 1;
  return {
    upload(m: Model) {
      if (m.fabric) {
        const {size, pixels} = m.fabric;
        gl.bindTexture(gl.TEXTURE_2D, fabric);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      gl.uniform3f(foil, ...m.foil);
      const sides = new Float32Array(m.vertices.length / 11);
      for (const limb of m.limbs) if (limb.arm) sides.fill(limb.side, limb.first, limb.end);
      gl.bindBuffer(gl.ARRAY_BUFFER, arms);
      gl.bufferData(gl.ARRAY_BUFFER, sides, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, strands);
      gl.bufferData(gl.ARRAY_BUFFER, m.strandCoordinates(), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      const vertices = new Float32Array(m.vertices);
      // Studio fabric supplies its own color. Keep just the baked fold shadow.
      if (m.fabric) {
        const { start, shadows } = m.fabric;
        for (let i = 0; i < shadows.length; i++) {
          const color = (start + i) * 11 + 6;
          vertices.fill(shadows[i], color, color + 3);
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.indices), gl.STATIC_DRAW);
      count = m.indices.length;
      head = m.offset;
      headScale = m.scale;
      bodyScale = m.height;
    },
    draw(angle: number, focus: Focus, seconds: number, dealer?: { serving: boolean; reacting: boolean; violet: boolean }) {
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      if (!w || !h || !count) return;
      const portrait = focus === 'Face',
        full = focus === 'Full';
      // Leave room for high hair on tall builds while preserving the apparent head size.
      const fullHeight = Math.max(6.53, (head + 1.52 * headScale) / 0.961);
      const wrist = focus === 'Wrist';
      const height = dealer ? Math.max(3.94, 2.85 * h / w) : wrist
        ? Math.max(1.35, (2.95 * h) / w)
        : Math.max(full ? fullHeight : portrait ? 2.87 : 3.96, ((full ? 3.4 : 2.73 * headScale) * h) / w);
      const center = dealer ? head - .64 : full
        ? height * 0.461
        : portrait
          ? head + 0.11 + Math.max(0, headScale - 1) * 1.35
          : wrist
            ? 1.91 * bodyScale
            : head - 1.23;
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(hostPose, dealer ? 1.48 : 0, dealer?.reacting ? .85 : dealer?.serving ? .42 * Math.sin(seconds * 6) : 0, dealer?.reacting && dealer.violet ? .98 : 0);
      gl.uniform1f(detail, Math.min(1, Math.max(0, ((h * headScale) / height - 36) / 115)));
      gl.uniform1f(clock, seconds % 600);
      gl.uniform4f(camera, angle, wrist ? -0.14 : 0.051, center, head);
      gl.uniform4f(
        view,
        (height * w) / h,
        height,
        0.019 * Math.sin(seconds * 2.6),
        0.94 * Math.max(0, 1 - Math.abs((seconds % 4.46) - 3.51) * 8),
      );
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      gl.endFrameEXP?.();
    },
    dispose() {
      gl.deleteTexture(fabric);
      gl.deleteBuffer(arms);
      gl.deleteBuffer(strands);
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(elements);
      gl.deleteProgram(program);
    },
  };
}
