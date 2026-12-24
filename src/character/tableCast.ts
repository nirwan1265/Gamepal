import type { CastLook } from './model';
import { presets } from './catalog';

function character(id: string, image: number, changes: Partial<CastLook>) {
  const base = presets[changes.frame === 'Male' ? 6 : 0].look;
  return { id, label: id, image, look: { ...base, ...changes, height: 170 } };
}

export const tableCast = [
  character('Gaurav', require('../../assets/avatars/not-used/portraits/topi.png'), {
    frame: 'Male', skin: '#925433', signature: 'waistcoat', hat: 'Topi', face: 'Square', outfit: 'Daura', fabric: '#175856', trim: '#efe3c6',
  }),
  character('Sudikshya', require('../../assets/avatars/not-used/portraits/cholo.png'), {
    hair: 'High bun', earrings: 'Hoops', outfit: 'Haku Patasi', fabric: '#af2037', trim: '#e5ae49',
  }),
  character('Dolma', require('../../assets/avatars/not-used/portraits/shawl.png'), {
    face: 'Round', signature: 'shawl', hair: 'Braid', hairColor: '#827673', build: 'Full', outfit: 'Chuba', fabric: '#453957', trim: '#973a4a', necklace: 'Type II', neckStone: 'Turquoise',
  }),
  character('Subhash', require('../../assets/avatars/not-used/portraits/jacket.png'), {
    frame: 'Male', face: 'Round', signature: 'guide', hair: 'French crop', outfit: 'Hoodie', fabric: '#edac28', trim: '#473949',
  }),
  character('Sujan', require('../../assets/avatars/not-used/portraits/glasses.png'), {
    frame: 'Male', face: 'Long', hair: 'Sweep', hairColor: '#dad5ca', beard: 'Moustache', glasses: 'Type I', frameMetal: 'Gold', signature: 'waistcoat', hat: 'Topi', hatColor: '#15202d', hatTrim: '#15202d', outfit: 'Daura', fabric: '#635f60', trim: '#efe6d3',
  }),
  character('Ramita', require('../../assets/avatars/not-used/portraits/sari.png'), {
    skin: '#995435', signature: 'sari', hair: 'Waves', face: 'Angular', outfit: 'Haku Patasi', fabric: '#23734c', trim: '#e8bc55', bangles: 'Gold stack',
  }),
  character('Aashish', require('../../assets/avatars/comic/beanie.png'), {
    frame: 'Male', face: 'Oval', hat: 'Beanie', hatColor: '#4082ff', outfit: 'Track suit', fabric: '#364968', trim: '#eee2bc',
  }),
];

export const celebrations: Record<string, string> = {
  Gaurav: 'tips his topi', Sudikshya: 'claps twice', Dolma: 'raises both hands',
  Subhash: 'pumps his fist', Sujan: 'takes a bow', Ramita: 'does a victory twirl',
  Aashish: 'jumps for joy',
};

export function footballCast(id: number, teamSize: number) {
  return tableCast[(id + (id < teamSize ? 0 : 3)) % tableCast.length];
}

export function volleyballCast(id: number, teamSize: number) {
  return tableCast[id < teamSize ? [0, 2][id - 1] : [5, 4, 1][id - teamSize]];
}

// The same gesture follows a character across both sports.
export function victoryPose(name: string, elapsed: number) {
  const beat = Math.min(1, Math.max(0, elapsed / .8));
  const lift = Math.sin(Math.PI * beat);
  const pose = { left: -.18, right: -.18, bend: .45, spread: .1, turn: 0, hop: 0, lean: 0 };
  switch (name) {
    case 'Gaurav': pose.right -= 2.2 * lift; pose.bend += .6 * lift; break;
    case 'Sudikshya': pose.left = pose.right = -1.15 * lift; pose.spread = -.8 * Math.abs(Math.sin(beat * Math.PI * 2)); break;
    case 'Dolma': pose.left = pose.right = -2.9 * lift; break;
    case 'Subhash': pose.right -= 2.7 * lift; pose.bend += .7 * lift; break;
    case 'Sujan': pose.lean = .75 * lift; break;
    case 'Ramita': pose.turn = 2 * Math.PI * beat; break;
    case 'Aashish': pose.hop = .65 * lift; pose.spread += .6 * lift; break;
  }
  return pose;
}
