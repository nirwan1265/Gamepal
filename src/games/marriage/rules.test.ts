import { describe, expect, it } from 'vitest';

import type { MarriageCard, MarriageRank, MarriageSuit } from './deck';
import { getMaalRole, validateFinalGroup, validateOpeningGroup } from './rules';

function card(rank: MarriageRank, suit: MarriageSuit, deck: 1 | 2 | 3 = 1): MarriageCard {
  return { id: `${deck}-${suit}-${rank}`, rank, suit, deck };
}

describe('validateOpeningGroup', () => {
  it('accepts a pure sequence of three or more cards', () => {
    expect(validateOpeningGroup([card('6', 'clubs'), card('7', 'clubs'), card('8', 'clubs')])).toEqual({ valid: true, kind: 'pure-sequence' });
    expect(validateOpeningGroup([card('10', 'hearts'), card('J', 'hearts'), card('Q', 'hearts'), card('K', 'hearts')])).toEqual({ valid: true, kind: 'pure-sequence' });
  });

  it('accepts ace only at the low or high end', () => {
    expect(validateOpeningGroup([card('A', 'spades'), card('2', 'spades'), card('3', 'spades')]).valid).toBe(true);
    expect(validateOpeningGroup([card('Q', 'spades'), card('K', 'spades'), card('A', 'spades')]).valid).toBe(true);
    expect(validateOpeningGroup([card('K', 'spades'), card('A', 'spades'), card('2', 'spades')]).valid).toBe(false);
  });

  it('accepts a tunnella and rejects an ordinary trial', () => {
    expect(validateOpeningGroup([card('8', 'clubs', 1), card('8', 'clubs', 2), card('8', 'clubs', 3)])).toEqual({ valid: true, kind: 'tunnella' });
    expect(validateOpeningGroup([card('8', 'clubs'), card('8', 'diamonds'), card('8', 'hearts')]).valid).toBe(false);
  });

  it('rejects sequence gaps and repeated ranks', () => {
    expect(validateOpeningGroup([card('6', 'clubs'), card('8', 'clubs'), card('9', 'clubs')]).valid).toBe(false);
    expect(validateOpeningGroup([card('7', 'clubs', 1), card('7', 'clubs', 2), card('8', 'clubs')]).valid).toBe(false);
  });
});

describe('getMaalRole', () => {
  const tiplu = card('7', 'diamonds');

  it('classifies the Bhoos/Pagat maal family', () => {
    expect(getMaalRole(card('7', 'diamonds', 2), tiplu)).toBe('tiplu');
    expect(getMaalRole(card('6', 'diamonds'), tiplu)).toBe('jhiplu');
    expect(getMaalRole(card('8', 'diamonds'), tiplu)).toBe('poplu');
    expect(getMaalRole(card('7', 'hearts'), tiplu)).toBe('alter');
    expect(getMaalRole(card('7', 'clubs'), tiplu)).toBe('ordinary-joker');
    expect(getMaalRole(card('9', 'diamonds'), tiplu)).toBeUndefined();
  });
});

describe('validateFinalGroup', () => {
  const aceOfHearts = card('A', 'hearts');

  it('accepts the clean 4-5-6 sequence from the reported game', () => {
    expect(validateFinalGroup([card('4', 'diamonds'), card('5', 'diamonds'), card('6', 'diamonds')], aceOfHearts)).toEqual({ valid: true, kind: 'pure-sequence' });
  });

  it('accepts natural and joker-assisted trials', () => {
    expect(validateFinalGroup([card('9', 'clubs'), card('9', 'diamonds'), card('9', 'spades')], aceOfHearts)).toEqual({ valid: true, kind: 'trial' });
    expect(validateFinalGroup([card('9', 'clubs'), card('9', 'diamonds'), card('A', 'clubs')], aceOfHearts)).toEqual({ valid: true, kind: 'dirty-trial' });
  });

  it('accepts four distinct suits in a final same-rank group, with a joker for a missing suit', () => {
    const tiplu = card('5', 'clubs');
    const threeSevens = [card('7', 'clubs'), card('7', 'hearts'), card('7', 'spades')];
    const fourSevens = [...threeSevens, card('7', 'diamonds')];
    const joker = card('5', 'hearts');
    expect(validateFinalGroup(fourSevens, tiplu)).toEqual({ valid: true, kind: 'trial' });
    expect(validateFinalGroup([...threeSevens, joker], tiplu)).toEqual({ valid: true, kind: 'dirty-trial' });
    expect(validateFinalGroup([...threeSevens, card('7', 'clubs', 2)], tiplu).valid).toBe(false);
    expect(validateFinalGroup([...fourSevens, joker], tiplu).valid).toBe(false);
    expect(validateOpeningGroup(fourSevens).valid).toBe(false);
  });

  it('accepts a maal joker filling a sequence gap', () => {
    expect(validateFinalGroup([card('4', 'clubs'), card('6', 'clubs'), card('A', 'spades')], aceOfHearts)).toEqual({ valid: true, kind: 'dirty-sequence' });
  });
});
