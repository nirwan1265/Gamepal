// Animal homes. Build the home, buy animals to live in it, feed them, then collect.
// Every animal eats one of the crops, so the fields feed the farm.
import type { CropId } from './crops';

export type Home = {
  name: string;
  np: string;
  level: number;
  cost: number;
  /** Footprint in tiles. */
  size: [number, number];
  animal: string;
  /** How many live here, and the price of one. */
  room: number;
  price: number;
  eats: CropId;
  /** What one animal gives, its value, the seconds it takes after eating, and XP. */
  gives: string;
  seconds: number;
  sell: number;
  xp: number;
};
export const homes = {
  coop: { name: 'Chicken home', np: 'कुखुराको खोर', level: 1, cost: 250, size: [3, 3], animal: 'Hen', room: 4, price: 60, eats: 'maize', gives: 'egg', seconds: 120, sell: 26, xp: 4 },
  cowshed: { name: 'Cow home', np: 'गाईगोठ', level: 3, cost: 525, size: [4, 3], animal: 'Cow', room: 2, price: 180, eats: 'grass', gives: 'milk', seconds: 200, sell: 30, xp: 6 },
  goatshed: { name: 'Goat home', np: 'बाख्राको खोर', level: 5, cost: 700, size: [3, 3], animal: 'Goat', room: 3, price: 200, eats: 'grass', gives: 'goatCheese', seconds: 280, sell: 40, xp: 7 },
  duckpond: { name: 'Duck pond', np: 'हाँस पोखरी', level: 7, cost: 850, size: [3, 3], animal: 'Duck', room: 3, price: 120, eats: 'rice', gives: 'duckEgg', seconds: 240, sell: 58, xp: 8 },
  beehives: { name: 'Bee home', np: 'मौरीघार', level: 8, cost: 900, size: [2, 2], animal: 'Bee', room: 3, price: 150, eats: 'mustard', gives: 'honey', seconds: 360, sell: 66, xp: 9 },
  pigsty: { name: 'Pig home', np: 'सुँगुरको खोर', level: 9, cost: 1050, size: [4, 3], animal: 'Pig', room: 2, price: 260, eats: 'potato', gives: 'mushroom', seconds: 300, sell: 50, xp: 9 },
  buffaloshed: { name: 'Buffalo home', np: 'भैंसीगोठ', level: 11, cost: 1400, size: [4, 3], animal: 'Buffalo', room: 2, price: 380, eats: 'grass', gives: 'buffaloMilk', seconds: 420, sell: 62, xp: 11 },
  sheepfold: { name: 'Sheep home', np: 'भेडाको खोर', level: 13, cost: 1600, size: [4, 3], animal: 'Sheep', room: 3, price: 300, eats: 'grass', gives: 'wool', seconds: 480, sell: 64, xp: 12 },
  yakshed: { name: 'Yak home', np: 'चौंरीगोठ', level: 16, cost: 2200, size: [4, 4], animal: 'Yak', room: 2, price: 520, eats: 'buckwheat', gives: 'yakButter', seconds: 600, sell: 120, xp: 16 },
} as const satisfies Record<string, Home>;
export type HomeId = keyof typeof homes;
export const animalGoods = {
  egg: 'Egg',
  milk: 'Milk',
  goatCheese: 'Goat cheese',
  duckEgg: 'Duck egg',
  honey: 'Honey',
  mushroom: 'Wild mushrooms',
  buffaloMilk: 'Buffalo milk',
  wool: 'Wool',
  yakButter: 'Yak butter',
} as const;
