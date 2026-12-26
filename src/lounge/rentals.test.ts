import {expect,it} from 'vitest';
import {initialWallet,readWallet} from '../arcade/shop';
import {activeRental,rentVehicle,vehicles,type Vehicle} from './rentals';
import {cycleMesh} from './cycles';
import {nearby,arrival} from './life';
import {travel} from './terrain';

it('keeps a single paid ride through reloads, expiring exactly six hours later',()=>{
  const start=123456;
  const rented=rentVehicle({...initialWallet,coins:35},'city',start);
  expect(rented.coins).toBe(25);
  const loaded=readWallet(JSON.stringify(rented));
  const end=start+6*3600000;
  expect(activeRental(loaded,end-1)?.model).toBe('city');
  expect(rentVehicle(loaded,'street',end-1)).toBe(loaded);
  expect(activeRental(loaded,end)).toBeUndefined();
  expect(rentVehicle(loaded,'street',end)).toMatchObject({coins:0,rental:{model:'street'}});
});

it('rejects insufficient funds and unknown models without charging',()=>{
  const wallet={...initialWallet,coins:9};
  expect(rentVehicle(wallet,'city',0)).toBe(wallet);
  expect(rentVehicle(wallet,'other' as Vehicle,0)).toBe(wallet);
  expect(activeRental({...wallet,rental:{model:'other' as Vehicle,expires:10}},0)).toBeUndefined();
});

it('has a reachable counter and finite vehicle geometry for every rental',()=>{
  const home=arrival('Cycle rental');
  expect(nearby(home)).toBe('Cycle rental');
  expect(travel(home,0,6).z).toBeLessThan(14);
  for(const model of Object.keys(vehicles) as Vehicle[]){
    const mesh=cycleMesh(model);
    expect(mesh.length%33).toBe(0);
    expect(mesh.every(Number.isFinite)).toBe(true);
  }
});
