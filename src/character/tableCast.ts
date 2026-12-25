import type { CastLook } from './model';
import { presets } from './catalog';

function character(id: string, image: number, changes: Partial<CastLook>) {
  const base = presets[changes.frame === 'Male' ? 6 : 0].look;
  return { id, label: id, image, look: { ...base, ...changes, height: 170 } };
}

export const tableCast = [
  character('Gaurav', require('../../assets/avatars/not-used/portraits/topi.png'), {
    frame: 'Male', skin: '#925433', signature: 'waistcoat', hat: 'Dhaka Topi', face: 'Square', outfit: 'Daura', fabric: '#175856', trim: '#efe3c6',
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
  character('Kiran', require('../../assets/avatars/cast/kiran.png'), {
    frame: 'Male', face: 'Oval', hair: 'Slick back', beard: 'Boxed', eyes: 'Almond', skin: '#c98256',
    outfit: 'Daura', signature: 'brocade', fabric: '#191824', trim: '#db4628',
  }),
  character('Sumnima', require('../../assets/avatars/cast/sumnima.png'), {
    face: 'Round', hair: 'Braid', eyes: 'Almond', earrings: 'Drops', necklace: 'Type II', neckStone: 'Ruby',
    outfit: 'Haku Patasi', signature: 'plume', fabric: '#961328', trim: '#f5d5bd', bangles: 'Gold stack',
  }),
  character('Anjana', require('../../assets/avatars/cast/anjana.png'), {
    face: 'Heart', hair: 'High bun', skin: '#cb8352', earrings: 'Hoops', necklace: 'Pearls',
    outfit: 'Haku Patasi', signature: 'rosette', fabric: '#dc2033', trim: '#fff6e6', bangles: 'Gold stack',
  }),
  character('Nima', require('../../assets/avatars/cast/nima.png'), {
    frame: 'Male', face: 'Round', hat: 'Dhaka Peaks', eyes: 'Sleepy',
    outfit: 'Daura', signature: 'satchel', fabric: '#e8e6d6', trim: '#99aaa9',
  }),
  character('Bikash', require('../../assets/avatars/cast/bikash.png'), {
    frame: 'Male', face: 'Long', build: 'Regular', skin: '#965733', hat: 'Dhaka Bands',
    outfit: 'Daura', signature: 'wrap', fabric: '#fff0d8', trim: '#caab88',
  }),
  character('Pranav', require('../../assets/avatars/cast/pranav.png'), {
    frame: 'Male', face: 'Angular', beard: 'Van Dyke', hat: 'Dhaka Topi',
    outfit: 'Daura', signature: 'dhaka', fabric: '#b22b43', trim: '#f8cc78', necklace: 'Rope chain',
  }),
  character('Mohan', require('../../assets/avatars/cast/mohan.png'), {
    frame: 'Male', face: 'Long', hair: 'Buzz', beard: 'Full', hairColor: '#696363', skin: '#925433',
    outfit: 'Chuba', signature: 'turban', fabric: '#e75b14', trim: '#ffc339', necklace: 'Type II', neckStone: 'Amber',
  }),
  character('Bishnu', require('../../assets/avatars/cast/bishnu.png'), {
    frame: 'Male', face: 'Square', hair: 'Buzz', hairColor: '#fff4df', beard: 'Braided', skin: '#a36140',
    outfit: 'Chuba', signature: 'saffron', fabric: '#ffcb27', trim: '#ee7718', necklace: 'Pendant',
  }),
  character('Sarita', require('../../assets/avatars/cast/sarita.png'), {
    face: 'Diamond', hair: 'Bob', skin: '#a85f3c', eyes: 'Lifted', earrings: 'Pearls', necklace: 'Type II', neckStone: 'Emerald',
    outfit: 'Haku Patasi', signature: 'sari', fabric: '#30458b', trim: '#ffd34c', bangles: 'Gold stack',
  }),
];

export const celebrations: Record<string, string> = {
  Gaurav: 'tips his topi', Sudikshya: 'claps twice', Dolma: 'raises both hands',
  Subhash: 'pumps his fist', Sujan: 'takes a bow', Ramita: 'does a victory twirl',
  Aashish: 'jumps for joy', Kiran: 'pumps his fist', Sumnima: 'raises both hands',
  Anjana: 'does a victory twirl', Nima: 'tips his topi', Bikash: 'tips his topi',
  Pranav: 'claps twice', Mohan: 'takes a bow', Bishnu: 'raises both hands', Sarita: 'jumps for joy',
};

export type Cast = typeof tableCast;

// The same gesture follows a character across both sports.
export function victoryPose(name: string, elapsed: number) {
  const beat = Math.min(1, Math.max(0, elapsed / .8));
  const lift = Math.sin(Math.PI * beat);
  const pose = { left: -.18, right: -.18, bend: .45, spread: .1, turn: 0, hop: 0, lean: 0 };
  switch (name) {
    case 'Nima':
    case 'Bikash':
    case 'Gaurav': pose.right -= 2.2 * lift; pose.bend += .6 * lift; break;
    case 'Pranav':
    case 'Sudikshya': pose.left = pose.right = -1.15 * lift; pose.spread = -.8 * Math.abs(Math.sin(beat * Math.PI * 2)); break;
    case 'Sumnima':
    case 'Bishnu':
    case 'Dolma': pose.left = pose.right = -2.9 * lift; break;
    case 'Kiran':
    case 'Subhash': pose.right -= 2.7 * lift; pose.bend += .7 * lift; break;
    case 'Mohan':
    case 'Sujan': pose.lean = .75 * lift; break;
    case 'Anjana':
    case 'Ramita': pose.turn = 2 * Math.PI * beat; break;
    case 'Sarita':
    case 'Aashish': pose.hop = .65 * lift; pose.spread += .6 * lift; break;
  }
  return pose;
}
