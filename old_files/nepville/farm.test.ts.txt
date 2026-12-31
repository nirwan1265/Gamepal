import { expect,it } from 'vitest';
import { totals } from '../account/model';
import { initialProgress } from '../arcade/progress';
import { initialWallet, readWallet, type Wallet } from '../arcade/shop';
import { catalog, farmMove, land, newFarm, nextLand, recipes } from './farm';

it('gives each profile a separate free plot and includes farm XP exactly once',()=>{
  const other=readWallet(JSON.stringify(initialWallet));
  const w=farmMove(initialWallet,{type:'collect',area:'beds',index:0},100);
  expect(other.farm).toBeUndefined();
  expect(newFarm().beds[0]?.id).toBe(0);
  expect(w.farm?.beds).toHaveLength(6);
  expect(w.farm?.xp).toBe(2);
  expect(w.coins).toBe(other.coins);
  expect(totals({...initialProgress,timeXP:98},w.farm?.xp)).toMatchObject({xp:100,level:2,played:0});
  expect(readWallet(JSON.stringify(w))).toEqual(w);
  expect(()=>readWallet(JSON.stringify({...w,farm:{...w.farm,xp:-1}}))).toThrow();
});

it('charges once and checks elapsed time after reopening for each crop',()=>{
  const crops=catalog.filter(c=>c.source==='Seeds');
  expect(crops).toHaveLength(25);
  crops.forEach(({cost,seconds,sell,xp},id)=>{
    const plant={type:'plant',bed:2,id} as const;
    const collect={type:'collect',area:'beds',index:2} as const;
    const wallet={...initialWallet,coins:cost};
    const planted=farmMove(wallet,plant,100);
    expect(planted.coins).toBe(0);
    expect(farmMove(planted,plant,101)).toBe(planted);
    const due=100+seconds*1000;
    expect(farmMove(planted,collect,due-1)).toBe(planted);
    const harvested=farmMove(readWallet(JSON.stringify(planted)),collect,due);
    expect(harvested.farm?.xp).toBe(xp);
    expect(farmMove(harvested,collect,due)).toBe(harvested);
    const paid=farmMove(harvested,{type:'sell',id,amount:1},due);
    expect(paid.coins).toBe(sell);
    expect(paid.coins).toBeGreaterThan(cost);
    if(!id)expect([cost,sell]).toEqual([10,12]);
    expect(paid.farm?.stock[id]).toBe(0);
  });
});

it('prevents overdrafts, invalid purchases, overselling and planting on occupied land',()=>{
  const w={...initialWallet,coins:0};
  for(const a of [{type:'plant',bed:2,id:0},{type:'buy',id:26},{type:'expand'}] as const)
    expect(farmMove(w,a,0)).toBe(w);
  for(const a of [
    {type:'plant',bed:0,id:2},{type:'plant',bed:2,id:25},{type:'plant',bed:7,id:1},
    {type:'buy',id:0},{type:'buy',id:25},{type:'sell',id:1,amount:1},{type:'sell',id:0,amount:-1},
    {type:'make',recipe:0},
  ] as const)expect(farmMove(initialWallet,a,0)).toBe(initialWallet);
});

it('regrows orchard and animal products only after collection',()=>{
  for(let id=25;id<catalog.length;id++){
    const index=id-25;
    const owned=newFarm().yard[index]!==null;
    const buy={type:'buy',id} as const;
    const w=owned?initialWallet:farmMove(initialWallet,buy,0);
    expect(w.coins).toBe(initialWallet.coins-(owned?0:catalog[id].cost));
    expect(farmMove(w,buy,1)).toBe(w);
    const collect={type:'collect',area:'yard',index} as const;
    const wait=catalog[id].seconds*1000;
    const once=farmMove(w,collect,wait);
    expect(farmMove(once,collect,wait*2-1)).toBe(once);
    expect(farmMove(once,collect,wait*2).farm?.stock[id]).toEqual(2);
  }
});

it('converts ingredients to a higher-value dish and pays only when sold',()=>{
  recipes.forEach(({needs,sell},recipe)=>{
    const farm=newFarm();
    needs.forEach(n=>farm.stock[n]=1);
    const w=farmMove({...initialWallet,farm},{type:'make',recipe},0);
    expect(w.farm?.xp).toBe(10);
    expect(w.coins).toBe(initialWallet.coins);
    expect(sell).toBeGreaterThan(needs.reduce((sum,id)=>sum+catalog[id].sell,0));
    expect(farmMove(w,{type:'make',recipe},0)).toBe(w);
    expect(farmMove(w,{type:'sell',id:catalog.length+recipe,amount:1},0).coins).toBe(w.coins+sell);
  });
});

it('preserves crops through every expansion and caps land purchases',()=>{
  let w:Wallet=initialWallet;
  for(const {cost,beds} of land.slice(1)){
    const prev=w;
    w=farmMove(w,{type:'expand'},1);
    expect(w.coins).toBe(prev.coins-cost);
    expect(w.farm?.beds).toHaveLength(beds);
    expect(w.farm?.beds.slice(0,6)).toEqual(newFarm().beds);
  }
  expect(nextLand(w.farm!)).toBeUndefined();
  expect(farmMove(w,{type:'expand'},2)).toBe(w);
});

it('charges per chosen bed and preserves its position and level restriction across saves',()=>{
  const added=farmMove(initialWallet,{type:'place',site:27},10);
  expect(added.farm?.locations).toEqual([0,1,2,3,4,5,27]);
  expect(added.coins).toBe(initialWallet.coins-25);
  expect(readWallet(JSON.stringify(added))).toEqual(added);
  expect(farmMove(added,{type:'place',site:27},11)).toBe(added);
  expect(farmMove(added,{type:'place',site:219},11)).toBe(added);
  const unlocked={...added,farm:{...added.farm!,xp:2900}};
  expect(farmMove(unlocked,{type:'place',site:219},11).farm?.locations?.at(-1)).toBe(219);
});

it('charges once per fence style and honors a saved active fence',()=>{
  const wallet={...initialWallet,farm:{...newFarm(),fence:8}};
  const bought=farmMove(wallet,{type:'fence',style:24},1);
  expect(bought.coins).toBe(wallet.coins-50);
  const switched=farmMove(bought,{type:'fence',style:8},2);
  expect(farmMove(switched,{type:'fence',style:24},3).coins).toBe(bought.coins);
  const poor={...wallet,coins:0};
  expect(farmMove(poor,{type:'fence',style:24},1)).toBe(poor);
});
