// The white bubbles over the farm: what a thing needs, or what it has ready.
import { goodsMesh } from './goodsMesh';
import { gathered } from './ground';
import { villageMesh } from './shapes';

const tau = Math.PI * 2;
/** Turn a good the way the shop pictures show it, and fit it to a circle. */
function picture(id: string, radius: number) {
  const data = goodsMesh(id);
  const [cy, sy, cx, sx] = [Math.cos(0.5), Math.sin(0.5), Math.cos(0.62), Math.sin(0.62)];
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < data.length; i += 11) {
    for (const k of [i, i + 3]) {
      const [x, y, z] = [data[k] * cy - data[k + 2] * sy, data[k + 1], data[k] * sy + data[k + 2] * cy];
      data.set([x, y * cx - z * sx, y * sx + z * cx], k);
    }
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], data[i + k]);
      high[k] = Math.max(high[k], data[i + k]);
    }
  }
  const size = (2 * radius) / Math.max(high[0] - low[0], high[1] - low[1]);
  for (let i = 0; i < data.length; i += 11)
    for (let k = 0; k < 3; k++) data[i + k] = k === 2 ? 0.03 + (data[i + 2] - low[2]) * size * 0.3 : (data[i + k] - (low[k] + high[k]) / 2) * size;
  return data;
}
export function bubbleMesh(id: string) {
  const m = villageMesh(true);
  for (const [r, z, color] of [[0.5, 0, '#6b3a1e'], [0.44, 0.012, '#ffffff']] as const) {
    for (let i = 0; i < 20; i++) m.tri([0, 0, z], [r * Math.cos((i * tau) / 20), r * Math.sin((i * tau) / 20), z], [r * Math.cos(((i + 1) * tau) / 20), r * Math.sin(((i + 1) * tau) / 20), z], color);
    m.tri([-0.4 * r, -r * 0.8, z], [0, -r * 1.45, z], [0.4 * r, -r * 0.8, z], color);
  }
  // Lit from above whichever way it faces, so the white stays white.
  const disc = m.vertices();
  for (let i = 0; i < disc.length; i += 11) disc.set([0, 1, 0], i + 3);
  return gathered([{ mesh: disc, x: 0, z: 0 }, { mesh: picture(id, 0.33), x: 0, z: 0 }]);
}
