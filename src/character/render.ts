import type { ExpoWebGLRenderingContext } from 'expo-gl';
import type { Model } from './geometry';

const vertex = `
attribute vec3 position, normal, color;
attribute float gloss, eyelid;
uniform vec4 camera; // angle, pitch, center, head level
uniform vec4 view; // width, height, breathing, blink
varying vec3 N, C;
varying float shine;
void main(){
 float a=camera.x, b=camera.y;
 mat3 spin=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
 mat3 pitch=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
 vec3 p=position;
 p.y-=eyelid*(p.y-camera.w+.066)*view.w;
 p.y+=view.z*smoothstep(.6,3.3,p.y)-camera.z;
 p=pitch*spin*p;
 gl_Position=vec4(p.xy*2./view.xy,-p.z*.2,1.);
 N=pitch*spin*normal;
 C=color;
 shine=gloss;
}`;
const fragment = `
precision mediump float;
varying vec3 N,C;
varying float shine;
void main(){
 vec3 n=normalize(N);
 vec3 L=normalize(vec3(-.54,.77,.63));
 float direct=max(dot(n,L),0.);
 float soft=smoothstep(-.52,.76,dot(n,L));
 float edge=pow(1.-clamp(n.z,0.,1.),3.);
 vec3 lit=C*(vec3(.58,.53,.63)+soft*vec3(.45,.45,.38)+direct*.14);
 lit+=shine*pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),22.);
 lit+=edge*(.14+max(0.,n.y)*.54)*vec3(.68,.84,1.);
 lit+=pow(max(dot(n,normalize(vec3(.76,.56,-.29))),0.),4.)*vec3(.53,.32,.18);
 gl_FragColor=vec4(lit,1.);
}`;

export type Focus = 'Full' | 'Face' | 'Detail';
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
  compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? 'Could not load character shader');
  gl.useProgram(program);
  const buffer = gl.createBuffer(),
    elements = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
  const camera = gl.getUniformLocation(program, 'camera'),
    view = gl.getUniformLocation(program, 'view');
  function attribute(name: string, size: number, start: number) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 44, start * 4);
  }
  attribute('position', 3, 0);
  attribute('normal', 3, 3);
  attribute('color', 3, 6);
  attribute('gloss', 1, 9);
  attribute('eyelid', 1, 10);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  let count = 0,
    head = 0,
    headScale = 1;
  return {
    upload(m: Model) {
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.vertices), gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.indices), gl.STATIC_DRAW);
      count = m.indices.length;
      head = m.offset;
      headScale = m.scale;
    },
    draw(angle: number, focus: Focus, seconds: number) {
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight;
      if (!w || !h || !count) return;
      const portrait = focus === 'Face',
        full = focus === 'Full';
      // Leave room for high hair on tall builds while preserving the apparent head size.
      const fullHeight = Math.max(6.53, (head + 1.52 * headScale) / 0.961);
      const height = Math.max(full ? fullHeight : portrait ? 2.87 : 3.96, ((full ? 3.4 : 2.73) * h) / w);
      const center = full
        ? height * 0.461
        : portrait
          ? head + 0.11 + Math.max(0, headScale - 1) * 1.35
          : head - 1.23;
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(camera, angle, 0.051, center, head);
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
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(elements);
      gl.deleteProgram(program);
    },
  };
}
