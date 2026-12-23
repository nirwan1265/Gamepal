import { expect, it } from 'vitest';
import { dealerTip, equip, withRewards, initialWallet, packs, readWallet } from './shop';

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

import { exchangeStars } from './shop';
import { creditStars, initialProgress, recordGame } from './progress';
import { starPacks, upgrade } from './training';

it('charges one currency and reconciles exchanged stars once across games and upgrades', () => {
  const coins = exchangeStars(initialWallet, 'coins', 10);
  expect(coins).toMatchObject({ coins: 9000, cash: 20, purchasedStars: 10 });
  const both = readWallet(JSON.stringify(exchangeStars(coins, 'cash', 10)));
  expect(both).toMatchObject({coins: 9000, cash: 15, purchasedStars: 20});
  expect(exchangeStars(both, 'cash', 50)).toBe(both);
  expect(exchangeStars(both, 'coins', -10)).toBe(both);
  const wallet = exchangeStars(both, 'coins', 100);
  expect(wallet).toBe(both);
  const credit = creditStars(initialProgress, both.purchasedStars!);
  const played = recordGame(credit, {slug:'volleyball', solo:true, won:true, day:'2026-12-19'});
  const more = creditStars(played, 120);
  const spent = {...more, training:upgrade(more.training, 'power')};
  expect(creditStars(spent, 120).training.stars).toBe(45);
  expect(starPacks.every(pack => pack.stars === pack.usd * 25)).toBe(true);
});

it('restores unlocked equipment without changing the balance or rejecting old saves', () => {
  const saved = readWallet(JSON.stringify({...initialWallet, gear:{spike:'Magic',carrom:'Jade',baghchal:'invalid'}}));
  expect(saved.gear).toMatchObject({spike:'Magic',carrom:'Jade',baghchal:'Wood'});
  expect(saved.coins).toBe(initialWallet.coins);
  expect(saved.cash).toBe(initialWallet.cash);
  expect(readWallet(JSON.stringify(initialWallet))).toEqual(initialWallet);
  expect(readWallet(JSON.stringify({...saved,gear:{spike:'invalid'}})).gear?.spike).toBe('Normal');
});

it('restores football kits and shots independently of volleyball including on older devices', () => {
  const load = (gear: object) => readWallet(JSON.stringify({ ...initialWallet, gear })).gear;
  expect(load({ spike: 'Meteor', shot: 'Tornado' })).toMatchObject({ spike: 'Meteor', shot: 'Normal' });
  expect(load({ spike: 'Frost' })).toMatchObject({ kit: 'Royal', shot: 'Normal', spike: 'Frost' });
  expect(load({ kit: 'Mint', shot: 'Fire', spike: 'Drop' })).toMatchObject({
    kit: 'Mint', shot: 'Fire', spike: 'Drop',
  });
  expect(load({ kit: 'unavailable', shot: 'invalid' })).toMatchObject({ kit: 'Royal', shot: 'Normal' });
});

it('records football results and credits the shared outdoor stars', () => {
  const game = { slug: 'football', day: '2026-12-19', solo: true };
  const win = recordGame(initialProgress, { ...game, won: true });
  const loss = recordGame(win, { ...game, won: false });
  expect(win.training.stars).toBe(25);
  expect(loss.training.stars).toBe(35);
  expect(loss.stats.football).toMatchObject({ played: 2, solo: 2, wins: 1 });
});

it('collects tips across reloads and pays the crossing tip once', () => {
  const start = dealerTip(initialWallet, () => 0);
  expect(start).toMatchObject({ coins: 9990, tipRemaining: 9990 });
  const almost = readWallet(JSON.stringify({ ...start, tipRemaining: 10 }));
  const winner = dealerTip(almost, () => 0.99999);
  expect(winner).toMatchObject({ coins: 10980, tipRemaining: 100000 });
  expect(dealerTip(winner)).toMatchObject({ coins: 10970, tipRemaining: 99990 });
  const short = { ...almost, coins: 9 };
  expect(dealerTip(short)).toBe(short);
});
