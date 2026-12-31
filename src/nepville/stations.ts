// Mills and food stations. Each one stands on the farm, takes crops and goods from storage,
// works for a while, and then the food waits there to be picked up.
// A recipe's price is worked out from what goes in and how long it takes, so cooking always
// pays more than selling the ingredients.
export type Recipe = { name: string; np?: string; level: number; needs: Record<string, number>; seconds: number };
export type Station = {
  name: string;
  np: string;
  note: string;
  kind: 'mill' | 'food';
  level: number;
  cost: number;
  size: [number, number];
  recipes: Record<string, Recipe>;
};
const make = (name: string, np: string, level: number, seconds: number, needs: Record<string, number>): Recipe => ({ name, np, level, seconds, needs });

export const stations = {
  // ------------------------------------------------------------------ mills
  watermill: {
    name: 'Water mill', np: 'घट्ट', note: 'Grinds grain into flour', kind: 'mill', level: 2, cost: 600, size: [4, 3],
    recipes: {
      wheatFlour: make('Wheat flour', 'गहुँको पिठो', 2, 60, { wheat: 2 }),
      maizeFlour: make('Maize flour', 'मकैको पिठो', 3, 70, { maize: 2 }),
      riceFlour: make('Rice flour', 'चामलको पिठो', 5, 100, { rice: 2 }),
      milletFlour: make('Millet flour', 'कोदोको पिठो', 10, 120, { millet: 2 }),
      buckwheatFlour: make('Buckwheat flour', 'फापरको पिठो', 12, 120, { buckwheat: 2 }),
    },
  },
  juicehouse: {
    name: 'Juice house', np: 'जुस घर', note: 'Fresh fruit juice', kind: 'mill', level: 2, cost: 450, size: [3, 3],
    recipes: {
      appleJuice: make('Apple juice', 'स्याउको जुस', 2, 50, { apple: 2 }),
      carrotJuice: make('Carrot juice', 'गाजरको जुस', 3, 50, { carrot: 2 }),
      orangeJuice: make('Orange juice', 'सुन्तलाको जुस', 4, 60, { orange: 2 }),
      caneJuice: make('Sugarcane juice', 'उखुको रस', 8, 80, { sugarcane: 1, lemon: 1 }),
      pomegranateJuice: make('Pomegranate juice', 'अनारको जुस', 16, 110, { pomegranate: 2 }),
    },
  },
  dairy: {
    name: 'Dairy', np: 'डेरी', note: 'Curd, ghee, paneer and chhurpi', kind: 'mill', level: 4, cost: 750, size: [3, 3],
    recipes: {
      curd: make('Curd', 'दही', 4, 120, { milk: 2 }),
      paneer: make('Paneer', 'पनिर', 5, 150, { milk: 2, lemon: 1 }),
      ghee: make('Ghee', 'घिउ', 6, 180, { milk: 3 }),
      jujuDhau: make('Juju dhau', 'जुजु धौ', 11, 240, { buffaloMilk: 2, honey: 1 }),
      chhurpi: make('Chhurpi', 'छुर्पी', 12, 300, { buffaloMilk: 3 }),
    },
  },
  oilpress: {
    name: 'Oil press', np: 'तेल मिल', note: 'Presses mustard and nuts', kind: 'mill', level: 5, cost: 650, size: [3, 3],
    recipes: {
      mustardOil: make('Mustard oil', 'तोरीको तेल', 5, 120, { mustard: 3 }),
      soyOil: make('Soybean oil', 'भटमासको तेल', 16, 180, { soybean: 3 }),
      walnutOil: make('Walnut oil', 'ओखरको तेल', 20, 240, { walnut: 2 }),
    },
  },
  ricemill: {
    name: 'Dhiki', np: 'ढिकी', note: 'Beats and puffs rice', kind: 'mill', level: 6, cost: 550, size: [3, 2],
    recipes: {
      chiura: make('Beaten rice', 'चिउरा', 6, 100, { rice: 2 }),
      bhuja: make('Puffed rice', 'भुजा', 7, 90, { rice: 1, mustardOil: 1 }),
    },
  },
  sugarmill: {
    name: 'Sugar mill', np: 'चिनी मिल', note: 'Sugar and chaku from cane', kind: 'mill', level: 8, cost: 1100, size: [4, 3],
    recipes: {
      sugar: make('Sugar', 'चिनी', 8, 90, { sugarcane: 1 }),
      chaku: make('Chaku', 'चाकु', 12, 200, { sugarcane: 2, ghee: 1 }),
    },
  },
  loom: {
    name: 'Weaving house', np: 'तान घर', note: 'Dhaka, topi and warm shawls', kind: 'mill', level: 13, cost: 2400, size: [3, 3],
    recipes: {
      yarn: make('Yarn', 'धागो', 13, 120, { wool: 1 }),
      topi: make('Dhaka topi', 'ढाका टोपी', 13, 260, { yarn: 2 }),
      shawl: make('Warm shawl', 'पछ्यौरी', 15, 420, { yarn: 3, turmeric: 1 }),
    },
  },
  // ------------------------------------------------------------------ food
  achar: {
    name: 'Achar house', np: 'अचार घर', note: 'Pickles in the sun', kind: 'food', level: 3, cost: 550, size: [3, 2],
    recipes: {
      tomatoAchar: make('Tomato achar', 'गोलभेडाको अचार', 3, 80, { tomato: 2, chilli: 1 }),
      gundruk: make('Gundruk', 'गुन्द्रुक', 4, 150, { greens: 3 }),
      mulaAchar: make('Radish achar', 'मुलाको अचार', 5, 120, { radish: 3, mustardOil: 1 }),
      aluAchar: make('Potato achar', 'आलुको अचार', 6, 110, { potato: 2, chilli: 1, lemon: 1 }),
      lapsiAchar: make('Lapsi achar', 'लप्सीको अचार', 10, 180, { lapsi: 2, sugar: 1 }),
      akabareAchar: make('Akabare achar', 'अकबरेको अचार', 14, 220, { akabare: 2, mustardOil: 1 }),
    },
  },
  momo: {
    name: 'Momo station', np: 'मःमः', note: 'Everybody’s favourite', kind: 'food', level: 5, cost: 1200, size: [3, 3],
    recipes: {
      vegMomo: make('Veg momo', 'भेज मःमः', 5, 150, { wheatFlour: 1, cabbage: 1, onion: 1 }),
      paneerMomo: make('Paneer momo', 'पनिर मःमः', 6, 170, { wheatFlour: 1, paneer: 1, spinach: 1 }),
      jholMomo: make('Jhol momo', 'झोल मःमः', 8, 200, { wheatFlour: 1, cabbage: 1, tomato: 2, garlic: 1 }),
      mushroomMomo: make('Mushroom momo', 'च्याउ मःमः', 9, 200, { wheatFlour: 1, mushroom: 1, onion: 1 }),
      chilliMomo: make('C-momo', 'सि-मःमः', 14, 240, { wheatFlour: 1, cabbage: 1, pepper: 1, akabare: 1 }),
    },
  },
  chiya: {
    name: 'Chiya pasal', np: 'चिया पसल', note: 'Tea, coffee and gossip', kind: 'food', level: 6, cost: 900, size: [3, 2],
    recipes: {
      milkTea: make('Milk tea', 'दूध चिया', 6, 70, { tea: 1, milk: 1 }),
      lemonTea: make('Lemon tea', 'कागती चिया', 6, 60, { tea: 1, lemon: 1 }),
      gingerTea: make('Ginger tea', 'अदुवा चिया', 8, 80, { tea: 1, milk: 1, ginger: 1 }),
      coffeeCup: make('Himalayan coffee', 'हिमाली कफी', 13, 100, { coffee: 1, milk: 1, sugar: 1 }),
      butterTea: make('Butter tea', 'नुनिलो चिया', 16, 120, { tea: 1, yakButter: 1 }),
    },
  },
  bhansa: {
    name: 'Bhansa ghar', np: 'भान्सा घर', note: 'Home-cooked Nepali meals', kind: 'food', level: 7, cost: 1800, size: [4, 3],
    recipes: {
      parotha: make('Aloo parotha', 'आलु परौठा', 7, 120, { potato: 2, wheatFlour: 1 }),
      dalBhat: make('Dal bhat', 'दाल भात', 7, 240, { rice: 2, lentils: 1, greens: 1, tomatoAchar: 1 }),
      friedRice: make('Egg fried rice', 'अण्डा फ्राइड राइस', 7, 150, { rice: 1, egg: 2, peas: 1 }),
      kheer: make('Kheer', 'खीर', 8, 200, { rice: 1, milk: 2, sugar: 1 }),
      dhindo: make('Dhindo thali', 'ढिँडो थाली', 10, 260, { milletFlour: 1, gundruk: 1, ghee: 1 }),
      kwati: make('Kwati', 'क्वाँटी', 16, 300, { beans: 1, peas: 1, lentils: 1, soybean: 1 }),
    },
  },
  selroti: {
    name: 'Sel roti stand', np: 'सेल रोटी', note: 'Sweet rings for festivals', kind: 'food', level: 8, cost: 1400, size: [3, 2],
    recipes: {
      sel: make('Sel roti', 'सेल रोटी', 8, 150, { riceFlour: 1, sugar: 1, ghee: 1 }),
      malpuwa: make('Malpuwa', 'मालपुवा', 9, 150, { wheatFlour: 1, sugar: 1, milk: 1 }),
      jeri: make('Jeri', 'जेरी', 10, 160, { wheatFlour: 1, sugar: 2, mustardOil: 1 }),
      honeySel: make('Honey sel', 'मह सेल', 14, 200, { riceFlour: 1, honey: 1, ghee: 1 }),
    },
  },
  lassi: {
    name: 'Lassi and kulfi cart', np: 'लस्सी', note: 'Something cold', kind: 'food', level: 9, cost: 1100, size: [2, 2],
    recipes: {
      sweetLassi: make('Sweet lassi', 'गुलियो लस्सी', 9, 80, { curd: 1, sugar: 1 }),
      mangoLassi: make('Mango lassi', 'आँप लस्सी', 9, 100, { curd: 1, mango: 1 }),
      kulfi: make('Kulfi', 'कुल्फी', 10, 160, { milk: 2, sugar: 1 }),
      strawberryIce: make('Strawberry ice cream', 'स्ट्रबेरी आइसक्रिम', 11, 170, { milk: 1, strawberry: 1, sugar: 1 }),
    },
  },
  chowmein: {
    name: 'Chowmein stall', np: 'चाउमिन', note: 'Noodles from a hot wok', kind: 'food', level: 10, cost: 1600, size: [3, 2],
    recipes: {
      vegChowmein: make('Chowmein', 'चाउमिन', 10, 160, { wheatFlour: 1, cabbage: 1, carrot: 1 }),
      eggChowmein: make('Egg chowmein', 'अण्डा चाउमिन', 10, 170, { wheatFlour: 1, egg: 1, onion: 1 }),
      thukpa: make('Thukpa', 'थुक्पा', 11, 220, { wheatFlour: 1, radish: 1, spinach: 1, chilli: 1 }),
      frenchFries: make('Fries', 'फ्रेन्च फ्राइज', 10, 100, { potato: 2, mustardOil: 1 }),
    },
  },
  bakery: {
    name: 'Bakery', np: 'बेकरी', note: 'Bread, toast and cake', kind: 'food', level: 11, cost: 2000, size: [3, 3],
    recipes: {
      bread: make('Bread', 'पाउरोटी', 11, 140, { wheatFlour: 2 }),
      butterRoti: make('Butter roti', 'बटर रोटी', 11, 110, { wheatFlour: 1, ghee: 1 }),
      cheeseToast: make('Cheese toast', 'चिज टोस्ट', 12, 110, { bread: 1, goatCheese: 1 }),
      carrotCake: make('Carrot cake', 'गाजर केक', 13, 260, { wheatFlour: 1, carrot: 2, egg: 2, sugar: 1 }),
    },
  },
  pizza: {
    name: 'Pizza oven', np: 'पिज्जा', note: 'Baked over firewood', kind: 'food', level: 12, cost: 2500, size: [3, 3],
    recipes: {
      margherita: make('Cheese pizza', 'चिज पिज्जा', 12, 220, { wheatFlour: 1, tomato: 2, paneer: 1 }),
      mushroomPizza: make('Mushroom pizza', 'च्याउ पिज्जा', 13, 240, { wheatFlour: 1, tomato: 1, mushroom: 1, paneer: 1 }),
      himalPizza: make('Himali pizza', 'हिमाली पिज्जा', 16, 300, { buckwheatFlour: 1, yakButter: 1, tomato: 1, spinach: 1 }),
    },
  },
  newari: {
    name: 'Newari khaja ghar', np: 'नेवारी खाजा', note: 'Samay baji and yomari', kind: 'food', level: 13, cost: 2800, size: [4, 3],
    recipes: {
      bara: make('Bara', 'बारा', 13, 160, { lentils: 2, mustardOil: 1 }),
      chatamari: make('Chatamari', 'चतामरी', 13, 180, { riceFlour: 1, egg: 1, tomato: 1 }),
      yomari: make('Yomari', 'योमरी', 14, 240, { riceFlour: 1, chaku: 1 }),
      samayBaji: make('Samay baji', 'समय बजि', 16, 320, { chiura: 1, egg: 1, soybean: 1, aluAchar: 1 }),
    },
  },
  burger: {
    name: 'Burger van', np: 'बर्गर', note: 'Rolls in from the highway', kind: 'food', level: 14, cost: 3000, size: [4, 2],
    recipes: {
      vegBurger: make('Veg burger', 'भेज बर्गर', 14, 180, { bread: 1, potato: 1, onion: 1, tomato: 1 }),
      eggBurger: make('Egg burger', 'अण्डा बर्गर', 14, 170, { bread: 1, egg: 1, cucumber: 1 }),
      buffaloCheese: make('Chhurpi burger', 'छुर्पी बर्गर', 15, 220, { bread: 1, chhurpi: 1, tomato: 1 }),
    },
  },
} as const satisfies Record<string, Station>;
export type StationId = keyof typeof stations;
/** How many things one station can have waiting or cooking. */
export const slots = 3;
