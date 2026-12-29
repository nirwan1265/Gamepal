import { data, high, indexCount, low, vertexCount } from './buddhaMesh';

const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const stride = 12;

// Decoded by hand because atob is not available on every native engine.
function unpack(text: string) {
  const lookup = new Uint8Array(128);
  for (let i = 0; i < 64; i++) lookup[digits.charCodeAt(i)] = i;
  const at = (i: number) => lookup[text.charCodeAt(i)];
  const bytes = new Uint8Array(vertexCount * stride + indexCount * 2);
  for (let i = 0, o = 0; o < bytes.length; i += 4) {
    const word = (at(i) << 18) | (at(i + 1) << 12) | (at(i + 2) << 6) | at(i + 3);
    bytes[o++] = word >> 16;
    bytes[o++] = word >> 8;
    bytes[o++] = word;
  }
  return new DataView(bytes.buffer);
}

/**
 * The seated Buddha modelled in tools/blender/swayambhu_buddha.blend, in the
 * city's 11-float vertex layout. Its base sits at y = 0 and it faces +z.
 */
export function buddha() {
  const view = unpack(data);
  const vertices = new Float32Array(vertexCount * 11);
  for (let i = 0; i < vertexCount; i++) {
    const from = i * stride,
      to = i * 11;
    for (let k = 0; k < 3; k++) {
      vertices[to + k] = low[k] + ((high[k] - low[k]) * view.getUint16(from + 2 * k, true)) / 65535;
      vertices[to + 3 + k] = view.getInt8(from + 6 + k) / 127;
      vertices[to + 6 + k] = view.getUint8(from + 9 + k) / 255;
    }
  }
  const indices = new Uint16Array(indexCount);
  for (let i = 0; i < indexCount; i++) indices[i] = view.getUint16(vertexCount * stride + 2 * i, true);
  return { vertices, indices };
}
