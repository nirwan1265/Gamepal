export const characterKey = 'gamepal.character.v1';
export const choices = {
  frame: ['Female', 'Male'],
  face: ['Oval', 'Round', 'Angular', 'Heart', 'Square', 'Long', 'Diamond', 'Pear', 'Oblong'],
  build: ['Petite', 'Regular', 'Athletic', 'Muscular', 'Full', 'Hourglass', 'Powerhouse'],
  hair: [
    'Sweep',
    'Quiff',
    'Curls',
    'High bun',
    'Bob',
    'Pigtails',
    'Waves',
    'Ponytail',
    'Braid',
    'Mohawk',
    'Buzz',
    'Bald',
    'Mullet',
    'Two block',
    'Curtains',
    'Comma',
    'French crop',
    'Wolf cut',
    'Slick back',
  ],
  beard: [
    'None',
    'Moustache',
    'Goatee',
    'Boxed',
    'Full',
    'Handlebar',
    'Chin strap',
    'Van Dyke',
    'Sideburns',
    'Braided',
    'Pencil',
  ],
  eyes: ['Open', 'Almond', 'Round', 'Lifted'],
  lashes: ['Natural', 'Mascara', 'Winged'],
  lowerLashes: ['Bare', 'Defined', 'Dramatic'],
  finish: ['Matte', 'Satin', 'Gloss', 'Shimmer'],
  lips: ['Smile', 'Full', 'Thin', 'Bow'],
  outfit: [
    'Jersey',
    'Hoodie',
    'Track suit',
    'Daura',
    'Haku Patasi',
    'Chuba',
    'Knight',
    'Gala',
    'Sun knight',
    'Ogre',
    'Crystal gown',
    'Rose gown',
    'Vampire',
    'Lab coat',
    'Ripped denim',
    'Hip hop',
  ],
  earrings: ['None', 'Studs', 'Hoops', 'Drops', 'Pearls'],
  bangles: ['None', 'Gold stack', 'Silver cuffs', 'Beaded'],
  necklace: ['None', 'Rope chain', 'Pendant', 'Pearls', 'Choker'],
  tattoo: ['None', 'Peaks', 'Sun', 'Bands', 'Bolt'],
  hat: ['None', 'Topi', 'Crown', 'Headband'],
} as const;
export const palettes = {
  skin: ['#ffe0c5', '#fcc39e', '#f4ab79', '#d48853', '#b9683f', '#9b5032', '#733921', '#502a23'],
  hairColor: [
    '#241930',
    '#502d27',
    '#88442b',
    '#e09a50',
    '#d9d7ed',
    '#a01c3d',
    '#7328bc',
    '#175fb6',
    '#218882',
    '#f0549a',
  ],
  iris: ['#46231e', '#a15120', '#cd9126', '#378d67', '#297acd', '#804cbf', '#6f8293'],
  lipstick: [
    'Natural',
    '#e58377',
    '#da3554',
    '#951b38',
    '#ad387a',
    '#784039',
    '#522443',
    '#ba4633',
    '#fd86ac',
    '#fb554b',
    '#833c58',
    '#bb7266',
    '#68212d',
  ],
  mascara: ['#231623', '#5f372f', '#2b4192', '#8e359a', '#087977', '#c03272'],
  shadow: ['None', '#9d513c', '#de7686', '#81489c', '#356bad', '#0a8a80', '#58364b', '#bd7a33'],
  glitter: ['None', '#ffca47', '#c3e0ff', '#ff85b8', '#c8a5ff', '#62efdd'],
  blush: ['None', '#f46176', '#ff905d', '#bb3756', '#bd5947', '#c54588'],
  fabric: [
    '#1561cd',
    '#12a08f',
    '#802dda',
    '#ee3458',
    '#ff7639',
    '#ffbd34',
    '#27304a',
    '#f8f4ec',
    '#881636',
    '#15202d',
  ],
  trim: ['#fff4cc', '#ffce39', '#fc3c42', '#ff84ae', '#53f0ea', '#4082ff', '#712dba', '#161531'],
} as const;
export type Look = { [K in keyof typeof choices]: (typeof choices)[K][number] } & {
  [K in keyof typeof palettes]: string;
} & { height: number; headSize: number; density: number };
export function buildForFrame(frame: Look['frame'], build: Look['build']): Look['build'] {
  if (build === 'Hourglass' || build === 'Powerhouse') return frame === 'Female' ? 'Hourglass' : 'Powerhouse';
  return build;
}

export function buildsFor(frame: Look['frame']) {
  return choices.build.filter((build) => buildForFrame(frame, build) === build);
}

const base: Look = {
  frame: 'Female',
  face: 'Heart',
  build: 'Regular',
  headSize: 100,
  density: 2,
  lowerLashes: 'Bare',
  mascara: '#231623',
  shadow: 'None',
  glitter: 'None',
  blush: 'None',
  finish: 'Satin',
  height: 170,
  hair: 'High bun',
  beard: 'None',
  eyes: 'Open',
  lashes: 'Mascara',
  lips: 'Smile',
  outfit: 'Jersey',
  tattoo: 'None',
  earrings: 'Studs',
  bangles: 'None',
  necklace: 'None',
  hat: 'None',
  skin: '#d48853',
  hairColor: '#241930',
  iris: '#46231e',
  lipstick: '#951b38',
  fabric: '#1561cd',
  trim: '#ffce39',
};
function preset(name: string, frame: Look['frame'], look: Partial<Look>) {
  return {
    name,
    look: {
      ...base,
      ...(frame === 'Male' ? ({ lashes: 'Natural', lipstick: 'Natural', earrings: 'None' } as const) : {}),
      frame,
      ...look,
    },
  };
}
export const presets = [
  preset('Maya', 'Female', {}),
  preset('Tara', 'Female', {
    hair: 'Waves',
    face: 'Oval',
    outfit: 'Haku Patasi',
    fabric: '#15202d',
    trim: '#fc3c42',
    eyes: 'Almond',
    skin: '#f4ab79',
  }),
  preset('Nisha', 'Female', {
    hair: 'Bob',
    face: 'Round',
    build: 'Full',
    outfit: 'Hoodie',
    fabric: '#ee3458',
    trim: '#fff4cc',
    iris: '#378d67',
    lashes: 'Winged',
    height: 160,
  }),
  preset('Kiran', 'Female', {
    hair: 'Braid',
    face: 'Angular',
    outfit: 'Knight',
    build: 'Muscular',
    hairColor: '#7328bc',
    fabric: '#27304a',
    iris: '#297acd',
    height: 185,
  }),
  preset('Anu', 'Female', {
    hair: 'Pigtails',
    face: 'Square',
    eyes: 'Round',
    skin: '#9b5032',
    outfit: 'Track suit',
    fabric: '#12a08f',
    trim: '#fff4cc',
    build: 'Athletic',
  }),
  preset('Rani', 'Female', {
    hair: 'Sweep',
    face: 'Long',
    hat: 'Crown',
    skin: '#b9683f',
    lips: 'Bow',
    outfit: 'Gala',
    hairColor: '#502d27',
    fabric: '#881636',
    build: 'Petite',
  }),
  preset('Aarav', 'Male', {
    hair: 'Quiff',
    face: 'Square',
    outfit: 'Hoodie',
    build: 'Athletic',
    fabric: '#ff7639',
    trim: '#161531',
    height: 180,
  }),
  preset('Bikash', 'Male', {
    hair: 'Buzz',
    hat: 'Topi',
    face: 'Long',
    outfit: 'Daura',
    fabric: '#f8f4ec',
    trim: '#161531',
    beard: 'Moustache',
  }),
  preset('Samir', 'Male', {
    hair: 'Curls',
    face: 'Round',
    eyes: 'Round',
    skin: '#9b5032',
    outfit: 'Jersey',
    fabric: '#ee3458',
    trim: '#fff4cc',
    tattoo: 'Bands',
    build: 'Muscular',
    height: 190,
  }),
  preset('Nima', 'Male', {
    hair: 'Sweep',
    face: 'Oval',
    eyes: 'Almond',
    outfit: 'Chuba',
    fabric: '#881636',
    build: 'Full',
    beard: 'Goatee',
  }),
  preset('Rohan', 'Male', {
    hair: 'Mohawk',
    hairColor: '#a01c3d',
    face: 'Angular',
    eyes: 'Lifted',
    skin: '#b9683f',
    outfit: 'Track suit',
    fabric: '#15202d',
    beard: 'Boxed',
  }),
  preset('Dev', 'Male', {
    hair: 'High bun',
    face: 'Heart',
    eyes: 'Almond',
    beard: 'Full',
    outfit: 'Knight',
    hairColor: '#502d27',
    fabric: '#27304a',
    iris: '#378d67',
    build: 'Petite',
    height: 160,
  }),
];
export function readLook(raw: string | null): Look {
  const look = { ...base };
  try {
    const data = JSON.parse(raw ?? 'null');
    if (data && typeof data === 'object') {
      for (const [key, options] of Object.entries({ ...choices, ...palettes })) {
        if ((options as readonly string[]).includes(data[key])) Object.assign(look, { [key]: data[key] });
      }
      if (data.earrings === undefined && look.frame === 'Male' && look.outfit !== 'Gala')
        look.earrings = 'None';
      if (Number.isInteger(data.headSize) && data.headSize >= 90 && data.headSize <= 110)
        look.headSize = data.headSize;
      if (Number.isInteger(data.density) && data.density >= 1 && data.density <= 5) look.density = data.density;
      if (Number.isInteger(data.height) && data.height >= 145 && data.height <= 200) look.height = data.height;
    }
  } catch {
    /* A damaged save should never block editing. */
  }
  look.build = buildForFrame(look.frame, look.build);
  return look;
}
export function shuffleLook(frame: Look['frame']): Look {
  const pick = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];
  const start = pick(presets.filter((p) => p.look.frame === frame)).look;
  return {
    ...start,
    outfit: pick(choices.outfit),
    earrings: pick(choices.earrings),
    bangles: pick(choices.bangles),
    necklace: pick(choices.necklace),
    hair: pick(choices.hair),
    face: pick(choices.face),
    skin: pick(palettes.skin),
    iris: pick(palettes.iris),
    hairColor: pick(palettes.hairColor),
    fabric: pick(palettes.fabric),
    trim: pick(palettes.trim),
    build: pick(buildsFor(frame)),
    height: 145 + Math.floor(Math.random() * 12) * 5,
  };
}
