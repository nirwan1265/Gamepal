import { describe, expect, it } from 'vitest';
import { characterLight } from './lighting';

describe('character lighting', () => {
  it('uses the studio-only inputs only in the studio parts, since sports share this shader', () => {
    // Keep what a sports game compiles: everything outside #ifdef STUDIO, or after its #else.
    const shared: string[] = [];
    let studio = false;
    for (const line of characterLight.split('\n')) {
      if (line.startsWith('#ifdef STUDIO')) studio = true;
      else if (line.startsWith('#else')) studio = !studio;
      else if (line.startsWith('#endif')) studio = false;
      else if (!studio) shared.push(line);
    }
    expect(shared.length).toBeGreaterThan(20);
    expect(shared.join('\n')).not.toMatch(/\b(flow|foil|time|fabric|flakes|random)\b/);
  });
});
