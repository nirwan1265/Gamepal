import type { Wallet } from '../arcade/shop';

export const rentalDuration = 6 * 60 * 60 * 1000;
export const rentalStand = { x: 23.4, z: 15 };
export const vehicles = {
  city: { name: 'City bicycle', color: '#16D9DE', price: 10, speed: 9, motor: false },
  trail: { name: 'Mountain bike', color: '#FFB848', price: 15, speed: 10, motor: false },
  enduro: { name: 'Full suspension', color: '#DEE7F5', price: 20, speed: 11, motor: false },
  street: { name: 'Street motorbike', color: '#ED414E', price: 25, speed: 13, motor: true },
  classic: { name: 'Royal Enfield Classic', color: '#718A54', price: 40, speed: 15, motor: true },
} as const;
export type Vehicle = keyof typeof vehicles;
export type Rental = { model: Vehicle; expires: number };

export function activeRental(w: Wallet, now: number) {
  const r = w.rental;
  return r && Object.hasOwn(vehicles,r.model) && Number.isSafeInteger(r.expires) && r.expires > now ? r : undefined;
}

export function rentVehicle(w: Wallet, model: Vehicle, now: number): Wallet {
  if (!Object.hasOwn(vehicles,model) || activeRental(w,now) || w.coins < vehicles[model].price) return w;
  return {...w, coins:w.coins-vehicles[model].price, rental:{model,expires:now+rentalDuration}};
}
