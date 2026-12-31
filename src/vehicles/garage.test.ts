import { expect, it } from 'vitest';
import { initialWallet, readWallet, type Wallet } from '../arcade/shop';
import { arrival, blocked, nearby, places } from '../lounge/life';
import { windowBikes } from '../lounge/pangraFront';
import { travel } from '../lounge/terrain';
import { pangraStore } from '../pasal/pangra';
import { brands, buyVehicle, cancelRental, chooseRide, currentRide, rentalTime, rentVehicle, rides, timeLeft, vehicleNames, vehicles, type Vehicle } from './garage';
import { bikeModel } from './models';

const rich: Wallet = { ...initialWallet, coins: 20000 };
const models = (w: Wallet, now: number) => rides(w, now).map((r) => r.model);

it('has the owner’s prices, two brands, and no real maker’s name', () => {
  expect(vehicleNames.map((v) => [vehicles[v].rent, vehicles[v].price])).toEqual([[10, 2500], [15, 3000], [40, 10000]]);
  expect(rentalTime).toBe(6 * 3600000);
  expect(vehicles.rani.brand).toBe(vehicles.hawa.brand);
  expect(Object.keys(brands).length).toBeLessThanOrEqual(3);
  const words = vehicleNames.map((v) => vehicles[v].name + vehicles[v].detail).join(' ');
  expect(words).not.toMatch(/hero|honda|shine|splendor|state|yamaha|bajaj|giant|trek/i);
});

it('rents one bicycle and one motorbike for six hours each', () => {
  const start = 123456;
  const one = rentVehicle({ ...rich, coins: 60 }, 'rani', start);
  expect(one.coins).toBe(50);
  const saved = readWallet(JSON.stringify(one)),
    end = start + rentalTime;
  expect(currentRide(saved, end - 1)).toEqual({ model: 'rani', expires: end });
  expect(currentRide(saved, end)).toBeUndefined();
  expect(rentVehicle(saved, 'hawa', start + 5)).toBe(saved);
  const both = rentVehicle(saved, 'gaida', start + 5);
  expect(both.coins).toBe(10);
  expect(currentRide(both, start + 5)?.model).toBe('gaida');
  // Going back to the first is free, and it keeps its time.
  const back = rentVehicle(both, 'rani', start + 9);
  expect(back.coins).toBe(10);
  expect(currentRide(back, start + 9)).toEqual({ model: 'rani', expires: end });
  // Give the bicycle back early: the motorbike stays and another bicycle can be rented.
  const returned = cancelRental({ ...back, coins: 15 }, 'rani', start + 10);
  expect(models(returned, start + 10)).toEqual(['gaida']);
  expect(models(rentVehicle(returned, 'hawa', start + 11), start + 11).sort()).toEqual(['gaida', 'hawa']);
});

it('keeps a bought bike for good, alongside a rental', () => {
  const now = 1000;
  const rented = rentVehicle(rich, 'hawa', now);
  const bought = buyVehicle(rented, 'hawa', now);
  expect(bought.coins).toBe(rich.coins - 15 - 3000);
  expect(rides(bought, now)).toEqual([{ model: 'hawa' }]);
  expect(buyVehicle(bought, 'hawa', now)).toBe(bought);
  expect(rentVehicle(bought, 'hawa', now)).toBe(bought);
  const later = now + 100 * rentalTime,
    saved = readWallet(JSON.stringify(bought));
  expect(currentRide(saved, later)).toEqual({ model: 'hawa' });
  expect(timeLeft({ model: 'hawa' }, later)).toBe('Yours');
  expect(timeLeft({ model: 'rani', expires: 312 * 60000 }, 0)).toBe('5h 12m left');
  const also = rentVehicle(saved, 'rani', later);
  expect(currentRide(also, later)?.model).toBe('rani');
  expect(currentRide(chooseRide(also, 'hawa', later), later)?.model).toBe('hawa');
  expect(chooseRide(also, 'gaida', later)).toBe(also);
  // When the rental ends you are back on your own bike.
  expect(currentRide(also, later + rentalTime)?.model).toBe('hawa');
});

it('never charges for something it cannot give', () => {
  const poor = { ...initialWallet, coins: 9 };
  for (const bike of [...vehicleNames, 'toString' as Vehicle]) {
    expect(rentVehicle(poor, bike, 0)).toBe(poor);
    expect(buyVehicle(poor, bike, 0)).toBe(poor);
  }
});

it('reads old and damaged saves', () => {
  const old = readWallet(JSON.stringify({ ...initialWallet, rental: { model: 'classic', expires: 500 }, spareRental: { model: 'trail', expires: 700 } }));
  expect(models(old, 1).sort()).toEqual(['gaida', 'hawa']);
  const odd = readWallet(JSON.stringify({ ...initialWallet, garage: ['rani', 'rani', 'rocket', 7], ride: 'rocket' }));
  expect(odd.garage).toEqual(['rani']);
  expect(odd.ride).toBeUndefined();
  expect(readWallet(JSON.stringify({ ...initialWallet, garage: 'rani' })).garage).toEqual([]);
});

it('builds whole models with their wheels on the ground', () => {
  for (const bike of vehicleNames) {
    const mesh = bikeModel(bike);
    expect(mesh.length % 33).toBe(0);
    expect(mesh.every(Number.isFinite)).toBe(true);
    let low = Infinity,
      long = 0;
    const codes = new Set<number>();
    for (let i = 0; i < mesh.length; i += 11) {
      low = Math.min(low, mesh[i + 1]);
      long = Math.max(long, Math.abs(mesh[i + 2]));
      codes.add(mesh[i + 10]);
    }
    expect(low).toBeGreaterThan(-0.01);
    expect(low).toBeLessThan(0.01);
    expect(long).toBeLessThan(1);
    for (const code of [20, 21, 30]) expect(codes.has(code), bike + ' joint ' + code).toBe(true);
    expect(mesh.length / 33).toBeLessThan(25000);
  }
});

it('shows all three in the shop, with room to walk up to each', () => {
  const { displays, nearest, clear, spawn } = pangraStore;
  expect(displays.map((d) => d.name)).toEqual(vehicleNames);
  expect(new Set(windowBikes.map((b) => b.bike)).size).toBe(3);
  // Walk everywhere from the door and see which bikes can be reached.
  const seen = new Set<string>(),
    found = new Set<number>(),
    queue = [[0, Math.round(spawn.z * 5)]];
  while (queue.length) {
    const [i, k] = queue.pop()!;
    if (seen.has(i + ',' + k) || !clear(i / 5, k / 5)) continue;
    seen.add(i + ',' + k);
    found.add(nearest(i / 5, k / 5));
    queue.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]);
  }
  for (const i of displays.keys()) expect(found.has(i)).toBe(true);
  expect(seen.has('17,-54'), 'the counter').toBe(true);
});

it('stands in the Chautari market with a door you can reach', () => {
  const home = arrival('Pangra Cycles'),
    shop = places['Pangra Cycles'];
  expect(nearby(home)).toBe('Pangra Cycles');
  expect(blocked(shop.x, shop.z, 0)).toBe(true);
  expect(Math.abs(travel(home, 0, -6).z - shop.z)).toBeLessThan(2.14);
});
