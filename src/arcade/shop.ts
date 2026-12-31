import { currencyOf, item, itemNames, type ItemName } from '../pasal/catalog';
import { readGarage, type Rental, type Vehicle } from '../vehicles/garage';
import type { Farm } from '../nepville/farm';
import { readFarm } from '../nepville/oldFarm';
import { addFish, type CatchBook, earnings, fishing, remaining, rodMove, type Cast, type RodAction } from '../lounge/fishing';
import { kits, shots, type Shot } from '../games/football/shots';
import { spikes, type Spike } from '../games/volleyball/spikes';

export const finishes = {
  carrom: { Gold: '#F2CC60', Jade: '#44dfb2', Sapphire: '#519efa' },
  baghchal: { Wood: '#D7B786', Sage: '#b9e8cb', Sky: '#c1daff' },
  'table-tennis': { Pearl: '#ffffff', Citrus: '#ffe137', Coral: '#ff7856' },
} as const;
export type Gear = { spike: Spike; shot: Shot; kit: keyof typeof kits; snakes: 'Classic' | 'Midnight' | 'Lagoon' } & {
  [K in keyof typeof finishes]: keyof (typeof finishes)[K];
};
export const defaults: Gear = { spike:'Normal', shot:'Normal', kit:'Royal', snakes:'Classic', carrom:'Gold', baghchal:'Wood', 'table-tennis':'Pearl' };

export const packs = {
  coins: [
    { usd: 3, amount: 500 }, { usd: 5, amount: 1000 }, { usd: 10, amount: 2500 },
    { usd: 25, amount: 7500 }, { usd: 50, amount: 17500 }, { usd: 100, amount: 40000 },
  ],
  cash: [1, 5, 10, 25, 50, 100].map(usd => ({ usd, amount: usd * 3 })),
};
export type Currency = keyof typeof packs;

type Skin = { name: string; currency: Currency; cost: number };
export const backs = {
  classic: { name: 'Classic Red', currency: 'coins', cost: 0 },
  frost: { name: 'Ice Crystal', currency: 'coins', cost: 1500 },
  nova: { name: 'Supernova', currency: 'cash', cost: 8 },
} as const satisfies Record<string, Skin>;
export const boards = {
  wood: { name: 'Walnut', currency: 'coins', cost: 0, light: '#F1DBAD', dark: '#9A6848', frame: '#784D34' },
  sky: { name: 'Blue Glacier', currency: 'coins', cost: 3000, light: '#D0F5FF', dark: '#4283B7', frame: '#1B396C' },
  plum: { name: 'Amethyst', currency: 'cash', cost: 15, light: '#FFE4F7', dark: '#9463B4', frame: '#512472' },
} as const satisfies Record<string, Skin & { light: string; dark: string; frame: string }>;
export const skins = { ...backs, ...boards };
export type SkinId = keyof typeof skins;
export type Wallet = {
  farm?: Farm;
  casinoChips?: number;
  cashCredit?: number;
  coinCredit?: number;
  /** Bikes: up to two rentals, the ones you bought, and the one you ride. See vehicles/garage.ts. */
  rental?: Rental;
  spareRental?: Rental;
  garage?: Vehicle[];
  ride?: Vehicle;
  cast?: Cast;
  rodBook?: CatchBook;
  blessingDay?: string;
  tipRemaining?: number;
  gear?: Gear;
  /** Special clothes and shoes bought at Pahiran in Chautari. */
  wardrobe?: ItemName[];
  coins: number;
  cash: number;
  credited?: number;
  purchasedStars?: number;
  owned: SkinId[];
  back: keyof typeof backs;
  board: keyof typeof boards;
};

export const initialWallet: Wallet = {
  coins: 10000, cash: 20, owned: ['classic', 'wood'], back: 'classic', board: 'wood',
};

// The balance, inventory and selection share one device record.
export function readWallet(raw: string | null): Wallet {
  if (raw === null) return initialWallet;
  const w = JSON.parse(raw);
  if (w?.farm !== undefined) w.farm = readFarm(w.farm);
  if (!Number.isSafeInteger(w?.coins) || w.coins < 0 || !Number.isSafeInteger(w.cash) || w.cash < 0 ||
      (w.tipRemaining !== undefined && (!Number.isSafeInteger(w.tipRemaining) || w.tipRemaining < 10 || w.tipRemaining > 100000 || w.tipRemaining % 10 !== 0)) ||
      (w.purchasedStars !== undefined && (!Number.isSafeInteger(w.purchasedStars) || w.purchasedStars < 0)) ||
      (w.credited !== undefined && (!Number.isSafeInteger(w.credited) || w.credited < 0)) ||
      !Array.isArray(w.owned) || !w.owned.every((id: unknown) => typeof id === 'string' && Object.hasOwn(skins, id)) ||
      !Object.hasOwn(backs, w.back) || !Object.hasOwn(boards, w.board) ||
      !w.owned.includes(w.back) || !w.owned.includes(w.board)) throw Error('Invalid wallet');
  if (w.wardrobe !== undefined)
    w.wardrobe = Array.isArray(w.wardrobe) ? [...new Set(w.wardrobe.filter((n: unknown) => itemNames.includes(n as ItemName)))] : [];
  readGarage(w);
  // Old cash remainders used ten-thousandths. New returns need millionths.
  if (w.cashCredit === undefined && Number.isSafeInteger(w.chipCredit) && w.chipCredit < 10000)
    w.cashCredit = w.chipCredit * 100;
  delete w.chipCredit;
  for (const key of ['casinoChips','cashCredit','coinCredit']) {
    if (!Number.isSafeInteger(w[key]) || w[key] < 0) delete w[key];
  }
  if (w.cashCredit >= 1000000) delete w.cashCredit;
  if (w.coinCredit >= 100) delete w.coinCredit;
  // Refund a paid, unfinished v1 cast once when it is migrated to v2.
  if(w.cast && typeof w.cast.roll==='number' && Number.isSafeInteger(w.cast.end)){
    w.coins+=fishing.cost;
    delete w.cast;
  }
  if(w.cast){
    const {start,seed,silver,gold,line}=w.cast;
    if(![start,seed,silver,gold].every(n=>Number.isSafeInteger(n)&&n>=0)||silver+gold>60||
       (line&&(!Number.isSafeInteger(line.time)||!Number.isFinite(line.x)||!Number.isFinite(line.y)||![0,5,25].includes(line.value))))delete w.cast;
  }
  // A v2 save can still have an open session from before the collection.
  if(w.cast && !w.rodBook)w.rodBook={0:w.cast.silver,12:w.cast.gold};
  if (w.gear) {
    const gear = { ...defaults };
    for (const [key, options] of Object.entries({ spike: spikes, shot: shots, kit: kits, snakes: { Classic:1, Midnight:1, Lagoon:1 }, ...finishes })) {
      const value = w.gear[key];
      if (typeof value === 'string' && Object.hasOwn(options, value)) Object.assign(gear, { [key]: value });
    }
    return { ...w, gear };
  }
  return w;
}

// Count play coins across the three hosts on this profile.
export function dealerTip(wallet: Wallet, random = Math.random): Wallet {
  if (wallet.coins < 10) return wallet;
  const target = () => 10000 + 10 * Math.floor(random() * 9001);
  const remaining = (wallet.tipRemaining ?? target()) - 10;
  return { ...wallet, coins: wallet.coins - 10 + (remaining === 0 ? 1000 : 0),
    tipRemaining: remaining === 0 ? target() : remaining };
}

export function equip(w: Wallet, id: SkinId): Wallet {
  const { currency, cost } = skins[id];
  const owned = w.owned.includes(id);
  if (!owned && w[currency] < cost) return w;
  const next = owned ? w : { ...w, [currency]: w[currency] - cost, owned: [...w.owned, id] };
  return id in backs ? { ...next, back: id as keyof typeof backs } : { ...next, board: id as keyof typeof boards };
}

// Apply only earnings since the last saved purchase, including after a reload.
export function withRewards(wallet: Wallet, earned: number): Wallet {
  const delta = earned - (wallet.credited ?? 0);
  return delta > 0 ? { ...wallet, credited: earned, cash: wallet.cash + delta } : wallet;
}

// Save the debit and lifetime grant together. Progress can replay a missed credit on reload.
export const exchangePacks = [10, 20, 50, 100, 250].map(stars => ({
  stars, coins: stars * 100, cash: stars / 2,
}));

export function exchangeStars(wallet: Wallet, currency: Currency, stars: number): Wallet {
  const pack = exchangePacks.find(item => item.stars === stars);
  if (!pack || wallet[currency] < pack[currency]) return wallet;
  return { ...wallet, [currency]: wallet[currency] - pack[currency], purchasedStars: (wallet.purchasedStars ?? 0) + stars };
}

export function villagePurchase(wallet:Wallet,kind:'tea'|'blessing',date=new Date(),random=Math.random):Wallet {
  if(kind==='tea')return wallet.coins<5?wallet:{...wallet,coins:wallet.coins-5};
  const day=date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate();
  if(Number(wallet.blessingDay)>=day)return wallet;
  return {...wallet,blessingDay:String(day),coins:wallet.coins+(random()<.25?25:0)};
}

export function fishingWallet(wallet:Wallet,action:RodAction,now:number,random:()=>number):Wallet{
  const r=wallet.cast;
  if(action==='start'){
    if(r||wallet.coins<fishing.cost)return wallet;
    return {...wallet,coins:wallet.coins-fishing.cost,rodBook:wallet.rodBook??{},cast:{start:now,seed:Math.floor(random()*4294967296),silver:0,gold:0}};
  }
  if(!r)return wallet;
  if(action==='finish')return remaining(r,now)?wallet:{...wallet,cast:undefined};
  const next=rodMove(r,action,now);
  if(next===r)return wallet;
  const gain=earnings(next)-earnings(r);
  const rodBook=gain?addFish(wallet.rodBook,next.line?.species??(gain===25?12:0)):wallet.rodBook;
  return {...wallet,cast:next,rodBook,coins:wallet.coins+gain};
}

/** Pay a fare or fee in play coins. Unchanged if the wallet can't cover it. */
export function spendCoins(wallet: Wallet, amount: number): Wallet {
  if (!Number.isInteger(amount) || amount <= 0 || wallet.coins < amount) return wallet;
  return { ...wallet, coins: wallet.coins - amount };
}

/** A gift or payment of play coins. Unchanged for anything but a whole positive amount. */
export function earnCoins(wallet: Wallet, amount: number): Wallet {
  if (!Number.isSafeInteger(amount) || amount <= 0) return wallet;
  return { ...wallet, coins: wallet.coins + amount };
}

/** Buy a shop item with play coins, or cash for glass-case sets. Unchanged if owned or unaffordable. */
export function buyItem(wallet: Wallet, name: ItemName): Wallet {
  const owned = wallet.wardrobe ?? [];
  const { price } = item(name);
  const purse = currencyOf(name);
  if (owned.includes(name) || wallet[purse] < price) return wallet;
  return { ...wallet, [purse]: wallet[purse] - price, wardrobe: [...owned, name] };
}
