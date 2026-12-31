// The bikes people can rent or buy, and the rules: 6 hours for a rental, for ever when bought.
// How each one rides is in specs.ts and how it looks is in models/.
// Brands and names are invented for the game; never use a real maker's.
import type { Wallet } from '../arcade/shop';

export const rentalTime = 6 * 60 * 60 * 1000;
/** At most three brands (owner decision), so there is no room for another. */
export const brands = { phirphire: 'Phirphire', gaida: 'Gaida', cheel: 'Cheel' } as const;
/** Where each bike is sold. */
export const bikeShops = { pangra: 'Pangra Cycles in Chautari', phatphate: 'Phatphate in Ason' } as const;

export const vehicles = {
  rani: {
    name: 'Phirphire Rani',
    brand: 'phirphire',
    kind: 'City bicycle',
    motor: false,
    /** Top speed in metres a second (x 3.6 for km/h). */
    speed: 9,
    kilos: 16,
    rent: 10,
    price: 2500,
    shop: 'pangra',
    color: '#35c3cf',
    detail: 'Easy and upright. Quick off the line, turns tightly, and its drift charges fast for a short boost.',
  },
  hawa: {
    name: 'Phirphire Hawa',
    brand: 'phirphire',
    kind: 'Road bicycle',
    motor: false,
    speed: 11,
    kilos: 9,
    rent: 15,
    price: 3000,
    shop: 'pangra',
    color: '#c07b45',
    detail: 'Light and fast. Needs a little longer to get going and a wider corner, with long drifts and a long boost.',
  },
  gaida: {
    name: 'Gaida 125',
    brand: 'gaida',
    kind: 'Motorbike',
    motor: true,
    speed: 15,
    kilos: 118,
    rent: 40,
    price: 10000,
    shop: 'pangra',
    color: '#c8202c',
    detail: 'Strong and heavy. Pulls hard, slides far in a drift, and shrugs off a bump. Roads only, not footpaths.',
  },
  bijuli: {
    name: 'Cheel Bijuli',
    brand: 'cheel',
    kind: 'Electric bicycle',
    motor: false,
    speed: 12.5,
    kilos: 32,
    rent: 40,
    price: 8000,
    shop: 'phatphate',
    color: '#b9ef3f',
    detail: 'The motor pulls you away at once. Fat tyres hold the road, so drifts are short and charge quickly.',
  },
  aandhi: {
    name: 'Cheel Aandhi',
    brand: 'cheel',
    kind: 'Racing bicycle',
    motor: false,
    speed: 14,
    kilos: 7,
    rent: 50,
    price: 10000,
    shop: 'phatphate',
    color: '#5a35d6',
    detail: 'The fastest bicycle in the valley. Light as a feather, with sweeping drifts and the longest boost.',
  },
  jhilke: {
    name: 'Gaida Jhilke',
    brand: 'gaida',
    kind: 'Street motorbike',
    motor: true,
    speed: 17,
    kilos: 137,
    rent: 80,
    price: 30000,
    shop: 'phatphate',
    color: '#2545cf',
    detail: 'Made for the city. Jumps off the line, turns in quickly for a motorbike, and stays easy in a drift. Roads only.',
  },
  gaida220: {
    name: 'Gaida 220',
    brand: 'gaida',
    kind: 'Sport motorbike',
    motor: true,
    speed: 19,
    kilos: 155,
    rent: 80,
    price: 30000,
    shop: 'phatphate',
    color: '#d9a441',
    detail: 'The fastest of them all. Heavy and stable, happiest on a long open road, with long slides and a big boost. Roads only.',
  },
} as const;
export type Vehicle = keyof typeof vehicles;
export type Rental = { model: Vehicle; expires: number };
/** A bike you can get on now. One without `expires` is bought. */
export type Ride = { model: Vehicle; expires?: number };

export const vehicleNames = Object.keys(vehicles) as Vehicle[];
const known = (model: unknown): model is Vehicle => typeof model === 'string' && Object.hasOwn(vehicles, model);
const running = (r: Rental | undefined, now: number) => (r && known(r.model) && Number.isSafeInteger(r.expires) && r.expires > now ? r : undefined);
export const owns = (w: Wallet, model: Vehicle) => !!w.garage?.includes(model);

/** Everything you can ride now: bought bikes first, then rentals. */
export function rides(w: Wallet, now: number): Ride[] {
  const rented = [running(w.rental, now), running(w.spareRental, now)].filter((r) => !!r);
  return [...(w.garage ?? []).map((model) => ({ model })), ...rented.filter((r) => !owns(w, r.model))];
}
/** The bike the bike button gets on: the last one you picked. */
export function currentRide(w: Wallet, now: number): Ride | undefined {
  const all = rides(w, now);
  return all.find((r) => r.model === w.ride) ?? all[0];
}
export function chooseRide(w: Wallet, model: Vehicle, now: number): Wallet {
  if (w.ride === model || !rides(w, now).some((r) => r.model === model)) return w;
  return { ...w, ride: model };
}

/** "5h 12m left", or "Yours" for a bought bike. */
export function timeLeft(r: Ride, now: number) {
  if (r.expires === undefined) return 'Yours';
  const minutes = Math.ceil((r.expires - now) / 60000);
  return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm left';
}

/** The rental that must end before this one can start: one bicycle and one motorbike at a time. */
export function inTheWay(w: Wallet, model: Vehicle, now: number) {
  return [running(w.rental, now), running(w.spareRental, now)].find((r) => r && r.model !== model && vehicles[r.model].motor === vehicles[model].motor);
}
export function rentVehicle(w: Wallet, model: Vehicle, now: number): Wallet {
  if (!known(model)) return w;
  if (rides(w, now).some((r) => r.model === model)) return chooseRide(w, model, now);
  if (inTheWay(w, model, now) || w.coins < vehicles[model].rent) return w;
  return {
    ...w,
    coins: w.coins - vehicles[model].rent,
    spareRental: running(w.rental, now) ?? running(w.spareRental, now),
    rental: { model, expires: now + rentalTime },
    ride: model,
  };
}
export function cancelRental(w: Wallet, model: Vehicle, now: number): Wallet {
  if (running(w.rental, now)?.model === model) return { ...w, rental: undefined };
  if (running(w.spareRental, now)?.model === model) return { ...w, spareRental: undefined };
  return w;
}
/** Buy a bike with coins. A rental of the same bike ends, because now it is yours. */
export function buyVehicle(w: Wallet, model: Vehicle, now: number): Wallet {
  if (!known(model) || owns(w, model) || w.coins < vehicles[model].price) return w;
  const next = cancelRental(w, model, now);
  return { ...next, coins: w.coins - vehicles[model].price, garage: [...(w.garage ?? []), model], ride: model };
}

// Bikes that were for rent before the shop opened. A rental that is still running gets the new one.
const renamed: Record<string, Vehicle> = { city: 'rani', trail: 'hawa', enduro: 'hawa', street: 'gaida', classic: 'gaida' };
/** Tidy the bikes in a saved wallet: old names become new ones and anything unknown is dropped. */
export function readGarage(w: Wallet) {
  for (const slot of ['rental', 'spareRental'] as const) {
    const r = w[slot];
    if (r && Object.hasOwn(renamed, r.model)) w[slot] = { ...r, model: renamed[r.model] };
  }
  if (w.garage !== undefined) w.garage = Array.isArray(w.garage) ? [...new Set(w.garage.filter(known))] : [];
  if (w.ride !== undefined && !known(w.ride)) delete w.ride;
}
