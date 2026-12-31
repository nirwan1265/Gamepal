// Draws the Nepville pictures from the game's own 3D models. This runs in a browser page:
// bundle it, open it, and call `drawSheet('goods')` and `drawSheet('farm')`.
// See docs/NEPVILLE_ART.md for the steps.
import { iconModels } from '../src/nepville/iconModels';
import { iconPixels, sheetColumns, sheets } from '../src/nepville/icons';

const vertex = `attribute vec3 p,n,c;uniform mat4 view;uniform vec3 light;varying vec3 v;varying float lit;
void main(){gl_Position=view*vec4(p,1.);v=c;lit=dot(normalize(n),light);}`;
const fragment = `precision highp float;varying vec3 v;varying float lit;
void main(){vec3 c=v*(.78+.36*max(lit,0.)+.10*min(lit,0.));c+=.06*pow(max(lit,0.),6.);gl_FragColor=vec4(c,1.);}`;

type Model = { mesh: () => Float32Array; turn?: number; tilt?: number };
export function drawAll(size = 160, only?: string[]) {
  const big = size * 3;
  const canvas = Object.assign(document.createElement('canvas'), { width: big, height: big });
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: true })!;
  const pr = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(pr, s);
  }
  gl.linkProgram(pr);
  gl.useProgram(pr);
  gl.enable(gl.DEPTH_TEST);
  const buffer = gl.createBuffer();
  const out: Record<string, string> = {};
  for (const [id, { mesh, turn = 0.62, tilt = 0.52 }] of Object.entries(iconModels as Record<string, Model>)) {
    if (only && !only.includes(id)) continue;
    const data = mesh();
    // Look from the front right and a little above, and fit the model to the square.
    const [c, s, ct, st] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
    const right = [c, 0, -s],
      up = [-s * st, ct, -c * st],
      back = [s * ct, st, c * ct];
    const along = (a: number[], i: number) => a[0] * data[i] + a[1] * data[i + 1] + a[2] * data[i + 2];
    let [l, r, b, t, n, f] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    for (let i = 0; i < data.length; i += 11) {
      const [x, y, z] = [along(right, i), along(up, i), along(back, i)];
      [l, r, b, t, n, f] = [Math.min(l, x), Math.max(r, x), Math.min(b, y), Math.max(t, y), Math.min(n, z), Math.max(f, z)];
    }
    const k = 1.86 / Math.max(r - l, t - b),
      d = 1.8 / (f - n);
    const m = [right, up, back.map((v) => -v)].map((a, i) => a.map((v) => v * [k, k, d][i]));
    const view = [m[0][0], m[1][0], m[2][0], 0, m[0][1], m[1][1], m[2][1], 0, m[0][2], m[1][2], m[2][2], 0, (-k * (l + r)) / 2, (-k * (b + t)) / 2, (d * (n + f)) / 2, 1];
    gl.viewport(0, 0, big, big);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [name, at] of [['p', 0], ['n', 12], ['c', 24]] as const) {
      const a = gl.getAttribLocation(pr, name);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 44, at);
    }
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, 'view'), false, view);
    const light = right.map((v, i) => -0.42 * v + 0.72 * up[i] + 0.56 * back[i]);
    const len = Math.hypot(...light);
    gl.uniform3f(gl.getUniformLocation(pr, 'light'), light[0] / len, light[1] / len, light[2] / len);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 11);
    // Shrink it with a thin dark outline, so it reads on any card.
    const small = Object.assign(document.createElement('canvas'), { width: size, height: size });
    const g = small.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    const edge = Object.assign(document.createElement('canvas'), { width: big, height: big });
    const e = edge.getContext('2d')!;
    e.drawImage(canvas, 0, 0);
    e.globalCompositeOperation = 'source-in';
    e.fillStyle = '#3b2415';
    e.fillRect(0, 0, big, big);
    const o = size * 0.012;
    for (let i = 0; i < 12; i++) g.drawImage(edge, o * Math.cos((i * Math.PI) / 6), o * Math.sin((i * Math.PI) / 6), size, size);
    g.drawImage(canvas, 0, 0, size, size);
    out[id] = small.toDataURL('image/png');
  }
  return out;
}
/** One whole sheet as a PNG data URL. */
export async function drawSheet(name: keyof typeof sheets) {
  const ids = sheets[name];
  const missing = ids.filter((id) => !iconModels[id]);
  if (missing.length) throw Error('No model for ' + missing.join(', '));
  const all = drawAll(iconPixels, ids);
  const sheet = Object.assign(document.createElement('canvas'), { width: iconPixels * sheetColumns, height: iconPixels * Math.ceil(ids.length / sheetColumns) });
  const g = sheet.getContext('2d')!;
  for (const [i, id] of ids.entries()) {
    const image = new Image();
    image.src = all[id];
    await image.decode();
    g.drawImage(image, (i % sheetColumns) * iconPixels, Math.floor(i / sheetColumns) * iconPixels);
  }
  return sheet.toDataURL('image/png');
}
Object.assign(window, { drawAll, drawSheet, iconIds: Object.keys(iconModels) });
