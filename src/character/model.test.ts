import { describe, it, expect } from 'vitest';
import { presets, readLook, choices, shuffleLook } from './catalog';
import { buildModel } from './model';

describe('character studio', () => {
  it('round trips each preset and tolerates older and damaged saves', () => {
    for (const p of presets) expect(readLook(JSON.stringify(p.look))).toEqual(p.look);
    expect(readLook('invalid')).toEqual(presets[0].look);
    expect(readLook('{"hair":"Braid","face":0,"height":301,"skin":"#fff"}')).toEqual({
      ...presets[0].look,
      hair: 'Braid',
    });
    for (const frame of choices.frame) {
      const look = shuffleLook(frame);
      expect(look.frame).toBe(frame);
      expect(readLook(JSON.stringify(look))).toEqual(look);
    }
  });
  it('produces finite indexed triangles within the mobile vertex budget', () => {
    const looks = [
      ...presets.map((p) => p.look),
      ...choices.outfit.map((outfit, i) => ({
        ...presets[i % presets.length].look,
        outfit,
        earrings: choices.earrings[i % choices.earrings.length],
        bangles: choices.bangles[i % choices.bangles.length],
        necklace: choices.necklace[i % choices.necklace.length],
        beard: choices.beard[i % choices.beard.length],
      })),
      ...choices.hair.map((hair, i) => ({
        ...presets[0].look,
        hair,
        beard: choices.beard[i % 5],
        outfit: choices.outfit[i % 8],
        tattoo: choices.tattoo[i % 5],
        height: i % 2 ? 145 : 200,
      })),
    ];
    for (const look of looks) {
      const m = buildModel(look);
      const count = m.vertices.length / 11;
      expect(count).toBeLessThan(65536);
      expect(m.vertices.every(Number.isFinite)).toBe(true);
      expect(m.indices.length % 3).toBe(0);
      expect(m.indices.every((i) => i >= 0 && i < count && Number.isInteger(i))).toBe(true);
    }
  });
});
