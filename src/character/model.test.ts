import { describe, it, expect } from 'vitest';
import { buildsFor, presets, readLook, choices, shuffleLook } from './catalog';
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
  it('keeps frame-specific builds consistent for saved and shuffled looks', () => {
    for (const frame of choices.frame) {
      const allowed = buildsFor(frame);
      const expected = frame === 'Female' ? 'Hourglass' : 'Powerhouse';
      expect(allowed).toContain(expected);
      expect(allowed).not.toContain(frame === 'Female' ? 'Powerhouse' : 'Hourglass');
      expect(allowed).toContain(shuffleLook(frame).build);
      for (const build of choices.build) {
        const look = { ...presets[0].look, frame, build };
        expect(readLook(JSON.stringify(look))).toEqual({ ...look, build: allowed.includes(build) ? build : expected });
      }
    }
  });
  it('persists makeup and proportion choices and rejects invalid numeric values', () => {
    const custom = {
      ...presets[0].look,
      build: 'Hourglass',
      headSize: 110,
      face: 'Pear',
      hair: 'Mullet',
      lowerLashes: 'Defined',
      density: 5,
      mascara: '#087977',
      shadow: '#81489c',
      blush: '#f46176',
      glitter: '#ffca47',
      finish: 'Gloss',
    };
    expect(readLook(JSON.stringify(custom))).toEqual(custom);
    expect(readLook('{"headSize":112,"density":-1}')).toMatchObject({ headSize: 100, density: 2 });
  });
  it('scales head geometry independently of the body', () => {
    const small = buildModel({ ...presets[0].look, headSize: 90 });
    const large = buildModel({ ...presets[0].look, headSize: 110 });
    expect(large.vertices.slice(0, 11)).toEqual(small.vertices.slice(0, 11));
    const top = (m: typeof small) => m.vertices.reduce((y, v, i) => (i % 11 === 1 ? Math.max(y, v) : y), 0);
    expect((top(large) - large.offset) / (top(small) - small.offset)).toBeCloseTo(110 / 90);
  });
  it('paints both cheeks and eyelids even with a resized head', () => {
    const look = { ...presets[0].look, headSize: 110, height: 145, blush: '#f46176', shadow: '#81489c' };
    const base = buildModel(look);
    for (const change of [{ blush: '#c54588' }, { shadow: '#356bad' }]) {
      const tinted = buildModel({ ...look, ...change });
      expect(tinted.vertices.some((v, i) => i % 11 === 6 && v !== base.vertices[i])).toBe(true);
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
      ...choices.face.map((face, i) => ({
        ...presets[0].look,
        face,
        build: choices.build[i % choices.build.length],
        headSize: 110,
        density: 5,
        lashes: 'Winged' as const,
        lowerLashes: 'Dramatic' as const,
        finish: 'Shimmer' as const,
        shadow: '#81489c',
        blush: '#f46176',
        glitter: '#ffca47',
        hair: 'Curls' as const,
        beard: 'Braided' as const,
        hat: 'Crown' as const,
        necklace: 'Pearls' as const,
        outfit: 'Sun knight' as const,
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
