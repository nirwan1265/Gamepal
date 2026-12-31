// What grows at Nepville: field crops and fruit trees. Names come with their Nepali name.
// To add a crop, add a row here; its look is in plants.ts and its picture in icons.ts.
// `level` is the farm level that unlocks it. `drinks` is how many times it must be watered:
// a crop only grows after a watering, and the slow ones get thirsty again halfway.
export type Crop = {
  name: string;
  np: string;
  level: number;
  /** Coins for the seed, coins for one of them, seconds to grow, and XP. One field gives two. */
  cost: number;
  sell: number;
  seconds: number;
  xp: number;
  drinks: 1 | 2;
};
const crop = (name: string, np: string, level: number, cost: number, harvest: number, seconds: number, xp: number): Crop => ({
  name,
  np,
  level,
  cost,
  sell: Math.round(harvest / 2),
  seconds,
  xp,
  drinks: seconds > 240 ? 2 : 1,
});
export const crops = {
  radish: crop('Radish', 'मुला', 1, 5, 10, 30, 2),
  grass: crop('Grass', 'घाँस', 1, 2, 4, 20, 1),
  tomato: crop('Tomato', 'गोलभेडा', 1, 6, 13, 45, 2),
  wheat: crop('Wheat', 'गहुँ', 1, 7, 15, 60, 3),
  maize: crop('Maize', 'मकै', 1, 8, 18, 75, 3),
  potato: crop('Potato', 'आलु', 2, 9, 20, 90, 4),
  carrot: crop('Carrot', 'गाजर', 2, 9, 19, 75, 4),
  greens: crop('Mustard greens', 'रायोको साग', 2, 8, 17, 60, 3),
  chilli: crop('Chilli', 'खुर्सानी', 3, 12, 27, 150, 5),
  peas: crop('Peas', 'केराउ', 3, 10, 22, 100, 4),
  onion: crop('Onion', 'प्याज', 3, 11, 24, 110, 4),
  cabbage: crop('Cabbage', 'बन्दा', 4, 13, 30, 180, 6),
  cauliflower: crop('Cauliflower', 'काउली', 4, 14, 32, 200, 6),
  garlic: crop('Garlic', 'लसुन', 4, 12, 27, 140, 5),
  rice: crop('Rice', 'धान', 5, 15, 36, 240, 7),
  mustard: crop('Mustard', 'तोरी', 5, 13, 30, 180, 6),
  spinach: crop('Spinach', 'पालुङ्गो', 5, 10, 21, 80, 4),
  tea: crop('Tea', 'चिया', 6, 18, 42, 300, 8),
  lentils: crop('Lentils', 'मुसुरो', 6, 15, 35, 210, 7),
  cucumber: crop('Cucumber', 'काँक्रो', 6, 12, 26, 120, 5),
  beans: crop('Green beans', 'सिमी', 7, 14, 31, 160, 6),
  eggplant: crop('Eggplant', 'भन्टा', 7, 16, 36, 210, 7),
  pumpkin: crop('Pumpkin', 'फर्सी', 7, 26, 68, 480, 13),
  sugarcane: crop('Sugarcane', 'उखु', 8, 24, 60, 420, 12),
  ginger: crop('Ginger', 'अदुवा', 8, 20, 48, 330, 9),
  gourd: crop('Bitter gourd', 'करेला', 9, 18, 42, 260, 8),
  turmeric: crop('Turmeric', 'बेसार', 9, 22, 54, 360, 10),
  strawberry: crop('Strawberry', 'स्ट्रबेरी', 10, 20, 46, 280, 9),
  millet: crop('Millet', 'कोदो', 10, 17, 40, 240, 8),
  lauka: crop('Bottle gourd', 'लौका', 11, 22, 53, 330, 10),
  iskus: crop('Chayote', 'इस्कुस', 11, 20, 48, 300, 9),
  buckwheat: crop('Buckwheat', 'फापर', 12, 19, 45, 270, 9),
  broccoli: crop('Broccoli', 'ब्रोकाउली', 12, 22, 52, 320, 10),
  coffee: crop('Coffee', 'कफी', 13, 30, 78, 540, 15),
  akabare: crop('Akabare chilli', 'अकबरे खुर्सानी', 14, 28, 72, 480, 14),
  pepper: crop('Bell pepper', 'भेडे खुर्सानी', 14, 22, 52, 300, 10),
  marigold: crop('Marigold', 'सयपत्री', 15, 20, 47, 260, 9),
  watermelon: crop('Watermelon', 'खरबुजा', 15, 36, 98, 720, 18),
  soybean: crop('Soybean', 'भटमास', 16, 21, 50, 300, 10),
  beetroot: crop('Beetroot', 'चुकन्दर', 16, 20, 47, 270, 9),
  banana: crop('Banana', 'केरा', 18, 34, 92, 660, 17),
  pineapple: crop('Pineapple', 'भुइँकटहर', 20, 44, 125, 900, 22),
} as const satisfies Record<string, Crop>;
export type CropId = keyof typeof crops;
/** How many a field, a tree and an animal give each time. */
export const yields = { field: 2, tree: 2, animal: 1 };

/** Fruit trees are bought once. Water one and it fruits; pick it and it wants water again. */
export type Tree = { name: string; fruit: string; np: string; level: number; cost: number; sell: number; seconds: number; xp: number };
const tree = (fruit: string, np: string, level: number, cost: number, sell: number, seconds: number, xp: number): Tree => ({
  name: fruit + ' tree',
  fruit,
  np,
  level,
  cost,
  sell,
  seconds,
  xp,
});
export const trees = {
  apple: tree('Apple', 'स्याउ', 1, 120, 16, 180, 4),
  lemon: tree('Lemon', 'कागती', 3, 170, 20, 220, 5),
  orange: tree('Orange', 'सुन्तला', 4, 220, 24, 260, 6),
  mango: tree('Mango', 'आँप', 6, 320, 38, 420, 9),
  guava: tree('Guava', 'अम्बा', 7, 340, 36, 380, 8),
  papaya: tree('Papaya', 'मेवा', 9, 400, 44, 480, 10),
  lapsi: tree('Lapsi', 'लप्सी', 10, 450, 48, 500, 11),
  litchi: tree('Litchi', 'लिची', 12, 520, 55, 560, 12),
  pear: tree('Pear', 'नासपाती', 14, 560, 52, 520, 11),
  pomegranate: tree('Pomegranate', 'अनार', 16, 680, 68, 680, 14),
  jackfruit: tree('Jackfruit', 'रुखकटहर', 18, 800, 90, 900, 18),
  walnut: tree('Walnut', 'ओखर', 20, 900, 95, 960, 19),
} as const satisfies Record<string, Tree>;
export type TreeId = keyof typeof trees;
