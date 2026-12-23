import type { CastLook } from './model';
import { presets } from './catalog';

function character(id: string, image: number, changes: Partial<CastLook>) {
  const base = presets[changes.frame === 'Male' ? 6 : 0].look;
  return { id, label: id, image, look: { ...base, ...changes, height: 170 } };
}

export const tableCast = [
  character('Dipesh', require('../../assets/avatars/not-used/portraits/topi.png'), {
    frame: 'Male', skin: '#925433', signature: 'waistcoat', hat: 'Topi', face: 'Square', outfit: 'Daura', fabric: '#175856', trim: '#efe3c6',
  }),
  character('Srijana', require('../../assets/avatars/not-used/portraits/cholo.png'), {
    hair: 'High bun', earrings: 'Hoops', outfit: 'Haku Patasi', fabric: '#af2037', trim: '#e5ae49',
  }),
  character('Dolma', require('../../assets/avatars/not-used/portraits/shawl.png'), {
    face: 'Round', signature: 'shawl', hair: 'Braid', hairColor: '#827673', build: 'Full', outfit: 'Chuba', fabric: '#453957', trim: '#973a4a', necklace: 'Type II', neckStone: 'Turquoise',
  }),
  character('Suman', require('../../assets/avatars/not-used/portraits/jacket.png'), {
    frame: 'Male', face: 'Round', signature: 'guide', hair: 'French crop', outfit: 'Hoodie', fabric: '#edac28', trim: '#473949',
  }),
  character('Hari', require('../../assets/avatars/not-used/portraits/glasses.png'), {
    frame: 'Male', face: 'Long', hair: 'Sweep', hairColor: '#dad5ca', beard: 'Moustache', glasses: 'Type I', frameMetal: 'Gold', signature: 'waistcoat', hat: 'Topi', hatColor: '#15202d', hatTrim: '#15202d', outfit: 'Daura', fabric: '#635f60', trim: '#efe6d3',
  }),
  character('Prakriti', require('../../assets/avatars/not-used/portraits/sari.png'), {
    skin: '#995435', signature: 'sari', hair: 'Waves', face: 'Angular', outfit: 'Haku Patasi', fabric: '#23734c', trim: '#e8bc55', bangles: 'Gold stack',
  }),
  character('Aashish', require('../../assets/avatars/comic/beanie.png'), {
    frame: 'Male', face: 'Oval', hat: 'Beanie', hatColor: '#4082ff', outfit: 'Track suit', fabric: '#364968', trim: '#eee2bc',
  }),
];
