import type { Wallet } from '../arcade/shop';

export const rentalDuration = 6 * 60 * 60 * 1000;
export const rentalStand = { x: 49, z: 10 };
export const vehicles = {
  city: { name: 'City bicycle', color: '#16D9DE', price: 10, speed: 9, motor: false },
  trail: { name: 'Mountain bike', color: '#FFB848', price: 15, speed: 10, motor: false },
  enduro: { name: 'Full suspension', color: '#DEE7F5', price: 20, speed: 11, motor: false },
  street: { name: 'Street motorbike', color: '#ED414E', price: 25, speed: 13, motor: true },
  classic: { name: 'Pahad Classic', color: '#718A54', price: 40, speed: 15, motor: true },
} as const;
export type Vehicle = keyof typeof vehicles;
export type Rental = { model: Vehicle; expires: number };

export function activeRental(w: Wallet, now: number) {
  const r = w.rental;
  return r && Object.hasOwn(vehicles, r.model) && Number.isSafeInteger(r.expires) && r.expires > now
    ? r
    : undefined;
}

export function otherRental(w: Wallet, now: number) {
  return activeRental({ ...w, rental: w.spareRental }, now);
}

export function cancelRental(w: Wallet, model: Vehicle, now: number): Wallet {
  if (activeRental(w, now)?.model === model) return { ...w, rental: undefined };
  if (otherRental(w, now)?.model === model) return { ...w, spareRental: undefined };
  return w;
}

export function rentVehicle(w: Wallet, model: Vehicle, now: number): Wallet {
  if (!Object.hasOwn(vehicles, model)) return w;
  const current = activeRental(w, now);
  const spare = otherRental(w, now);
  if (spare?.model === model) return { ...w, rental: spare, spareRental: current };
  const { motor, price } = vehicles[model];
  if ([current, spare].some((r) => r && vehicles[r.model].motor === motor) || w.coins < price) return w;
  return {
    ...w,
    coins: w.coins - price,
    spareRental: current ?? spare,
    rental: { model, expires: now + rentalDuration },
  };
}
