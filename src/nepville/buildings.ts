// The rest of the farm: house, barn, silo, well, water tank, order board and decorations.
// Buildings with styles can change their looks; the first style is free.
export type Building = {
  name: string;
  np: string;
  note: string;
  level: number;
  cost: number;
  size: [number, number];
  styles?: Record<string, { name: string; cost: number }>;
};
export const buildings = {
  house: {
    name: 'House', np: 'घर', note: 'Your home. Pick the style you like.', level: 1, cost: 0, size: [4, 4],
    styles: {
      village: { name: 'Village house', cost: 0 },
      newari: { name: 'Newari house', cost: 1500 },
      sherpa: { name: 'Sherpa house', cost: 1500 },
      thatched: { name: 'Round thatched house', cost: 1200 },
      modern: { name: 'City house', cost: 2500 },
      darbar: { name: 'White palace', cost: 6000 },
    },
  },
  barn: {
    name: 'Barn', np: 'भण्डार', note: 'Keeps milk, eggs, flour and cooked food.', level: 1, cost: 0, size: [5, 4],
    styles: {
      red: { name: 'Village barn', cost: 0 },
      blue: { name: 'Blue barn', cost: 800 },
      stone: { name: 'Stone barn', cost: 1200 },
    },
  },
  silo: {
    name: 'Silo', np: 'भकारी', note: 'Keeps crops, fruit and grass.', level: 1, cost: 0, size: [3, 3],
    styles: {
      bhakari: { name: 'Bamboo bhakari', cost: 0 },
      red: { name: 'Red silo', cost: 600 },
      steel: { name: 'Steel silo', cost: 900 },
      pagoda: { name: 'Pagoda silo', cost: 1500 },
      snow: { name: 'Snowy silo', cost: 1800 },
    },
  },
  tank: {
    name: 'Water tank', np: 'पानी ट्याङ्की', note: 'Holds the water you collect.', level: 1, cost: 0, size: [2, 2],
    styles: {
      timber: { name: 'Timber tower', cost: 0 },
      black: { name: 'Rooftop tank', cost: 400 },
      stone: { name: 'Stone tower', cost: 900 },
      flower: { name: 'Flower tower', cost: 1400 },
    },
  },
  well: { name: 'Well', np: 'इनार', note: 'Fills by itself. Tap it to collect the water.', level: 1, cost: 400, size: [2, 2] },
  board: { name: 'Order board', np: 'अर्डर बोर्ड', note: 'What the village wants today.', level: 1, cost: 0, size: [2, 1] },
} as const satisfies Record<string, Building>;
export type BuildingId = keyof typeof buildings;

/** Only for looks. Flat ones can be walked on. */
export type Decor = { name: string; np: string; level: number; cost: number; size: [number, number]; flat?: boolean };
export const decor = {
  path: { name: 'Stone path', np: 'ढुङ्गे बाटो', level: 1, cost: 5, size: [1, 1], flat: true },
  flowers: { name: 'Flower bed', np: 'फूलबारी', level: 1, cost: 20, size: [1, 1] },
  haystack: { name: 'Haystack', np: 'परालको कुन्यू', level: 2, cost: 60, size: [2, 2] },
  scarecrow: { name: 'Scarecrow', np: 'बुख्याँचा', level: 2, cost: 50, size: [1, 1] },
  bench: { name: 'Bench', np: 'बेन्च', level: 3, cost: 70, size: [2, 1] },
  lamp: { name: 'Solar lamp', np: 'सोलार बत्ती', level: 4, cost: 90, size: [1, 1] },
  tulsi: { name: 'Tulsi math', np: 'तुलसी मठ', level: 4, cost: 150, size: [1, 1] },
  flags: { name: 'Prayer flags', np: 'लुङ्दर', level: 5, cost: 180, size: [4, 1] },
  dhara: { name: 'Stone spout', np: 'ढुङ्गे धारा', level: 7, cost: 400, size: [3, 2] },
  pond: { name: 'Lotus pond', np: 'कमल पोखरी', level: 8, cost: 500, size: [3, 3] },
  chautari: { name: 'Chautari', np: 'चौतारी', level: 9, cost: 700, size: [4, 4] },
  swing: { name: 'Dashain swing', np: 'लिङ्गे पिङ', level: 10, cost: 800, size: [4, 3] },
  stupa: { name: 'Little stupa', np: 'चैत्य', level: 12, cost: 1200, size: [3, 3] },
} as const satisfies Record<string, Decor>;
export type DecorId = keyof typeof decor;
