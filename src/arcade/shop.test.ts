import { expect, it } from 'vitest';
import { equip, withRewards, initialWallet, packs, readWallet } from './shop';

it('starts a fresh device once and preserves spent balances and equipped skins through reload', () => {
  const first = readWallet(null);
  expect(first).toMatchObject({ coins: 10000, cash: 20 });
  const equipped = equip(equip(first, 'plum'), 'frost');
  const saved = readWallet(JSON.stringify(equipped));
  expect(saved).toMatchObject({ coins: 8500, cash: 5, back: 'frost', board: 'plum' });
  expect(equip(equip(saved, 'classic'), 'frost')).toEqual(saved);
  expect(equip(equip(saved, 'wood'), 'plum')).toEqual(saved);
  expect(equip(saved, 'nova')).toBe(saved);
  expect(initialWallet.cash).toBe(20);
});

it('keeps zero balances, refuses unaffordable skins and rejects invalid saves', () => {
  const empty = readWallet(JSON.stringify({ ...initialWallet, coins: 0, cash: 0 }));
  expect(equip(empty, 'sky')).toBe(empty);
  expect(equip(empty, 'nova')).toBe(empty);
  expect(() => readWallet('bad')).toThrow();
  expect(() => readWallet(JSON.stringify({ ...empty, back: 'nova' }))).toThrow();
  expect(() => readWallet(JSON.stringify({ ...empty, cash: -1 }))).toThrow();
});

it('lists the preview tiers through $100 and keeps cash at three per dollar', () => {
  expect(packs.coins.map(({ usd, amount }) => [usd, amount])).toEqual(
    [[3,500],[5,1000],[10,2500],[25,7500],[50,17500],[100,40000]]);
  expect(packs.cash.map(p => p.usd)).toEqual([1,5,10,25,50,100]);
  expect(packs.cash.every(p => p.amount === p.usd * 3)).toBe(true);
});

it('spends earned cash without re-crediting it on reload', () => {
  const bought = equip(equip(withRewards(initialWallet, 4), 'plum'), 'nova');
  const saved = readWallet(JSON.stringify(bought));
  expect(withRewards(saved, 4).cash).toBe(1);
  expect(withRewards(saved, 9).cash).toBe(6);
});
