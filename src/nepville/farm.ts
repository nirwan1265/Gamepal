import type { Wallet } from '../arcade/shop';

import {sites,layout,level,requiredLevel,bedPrice} from './land';

// Nepville v1. IDs follow the two sprite sheets and are part of the save format.
type Source = 'Seeds' | 'Trees' | 'Animals';
function item(name:string, cost:number, sell:number, seconds:number, xp:number, source:Source='Seeds', produce=name) {
  return {name, cost, sell, seconds, xp, source, produce};
}
export const catalog = [
  item('Tomato',10,12,30,2), item('Carrot',10,13,45,3), item('Potato',12,16,60,4),
  item('Wheat',10,14,60,4), item('Maize',15,21,90,5), item('Eggplant',16,23,120,6),
  item('Chilli',18,26,150,7), item('Cabbage',20,29,180,8), item('Cauliflower',22,32,210,9),
  item('Pumpkin',35,56,480,16), item('Strawberry',24,35,240,10), item('Watermelon',44,72,720,20),
  item('Cucumber',14,19,75,4), item('Onion',16,22,90,5), item('Garlic',18,25,120,6),
  item('Peas',12,15,45,3), item('Radish',10,12,30,2), item('Broccoli',25,38,300,12),
  item('Bell pepper',20,30,210,9), item('Banana',36,60,600,18), item('Rice',22,34,270,11),
  item('Beetroot',18,27,180,8), item('Spinach',10,13,45,3), item('Ginger',28,44,360,14),
  item('Pineapple',50,85,900,25),
  item('Apple tree',85,12,180,5,'Trees','Apple'), item('Orange tree',110,17,240,7,'Trees','Orange'),
  item('Lemon tree',130,20,300,9,'Trees','Lemon'), item('Mango tree',195,32,480,12,'Trees','Mango'),
  item('Hen',75,10,120,4,'Animals','Egg'), item('Cow',145,20,240,8,'Animals','Milk'),
  item('Goat',185,28,360,10,'Animals','Goat cheese'), item('Yak',255,40,540,15,'Animals','Yak butter'),
];
export const fences=['Timber rails','Double gate','Pointed palisade','Hanging mesh','Braced gate','Arched gate','Stone posts','Rubble wall','Stone blocks','Cross gate','Stone and rail','Boulder rail','Low rails','Pickets','Diagonal rail','Split rail','Rope','White rails','Woven willow','Stake fence','Lattice','Crossbucks','Lashed poles','Plank fence','Cable'] as const;
export function fencePrice(f:Farm,id:number){
  return id===0||id===f.fence||f.ownedFences?.includes(id)?0:10+5*Math.floor(id/3);
}
export const recipes = [
  {produce:'Tomato achar',needs:[0,6],sell:51},
  {produce:'Aloo paratha',needs:[2,3],sell:42},
  {produce:'Egg fried rice',needs:[29,20],sell:59},
  {produce:'Apple kheer',needs:[25,30,20],sell:91},
  {produce:'Mango lassi',needs:[28,30],sell:72},
  {produce:'Butter roti',needs:[32,3],sell:73},
  {produce:'Cheese toast',needs:[31,3],sell:58},
  {produce:'Apple juice',needs:[25],sell:19},{produce:'Wheat flour',needs:[3],sell:21},
  {produce:'Rice flour',needs:[20],sell:42},
];
export const goods = [...catalog,...recipes];
export const land = [
  {beds:6,cost:0}, {beds:9,cost:65}, {beds:12,cost:150}, {beds:16,cost:320},
  {beds:20,cost:560}, {beds:25,cost:900},
];
export type Plant = {id:number; readyAt:number};
export type Farm = {
  ownedFences?:number[]; fence?:number; barnLevel?:number; locations?:number[]; version:1; xp:number; beds:(Plant|null)[]; yard:(Plant|null)[]; stock:number[];
};
const ripe=(id:number)=>({id,readyAt:0});
export function newFarm():Farm {
  return {version:1,xp:0,beds:[ripe(0),ripe(1),null,ripe(9),null,ripe(3)],
    yard:[ripe(25),null,null,null,ripe(29),null,null,null],stock:goods.map(()=>0)};
}
export const nextLand=(farm:Farm)=>land.find(l=>l.beds>farm.beds.length);
const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0;
export function validFarm(f:Farm) {
  const valid=(p:Plant|null,id?:number)=>p===null || (p && natural(p.id) && natural(p.readyAt) &&
    (id===undefined ? catalog[p.id]?.source==='Seeds' : p.id===id));
  return f?.version===1 && natural(f.xp) && Array.isArray(f.beds) && (f.locations===undefined?land.some(l=>l.beds===f.beds.length):Array.isArray(f.locations)&&f.locations.length===f.beds.length&&new Set(f.locations).size===f.locations.length&&f.locations.every(i=>natural(i)&&!!sites[i]&&requiredLevel(sites[i])<=level(f.xp))) &&
    f.beds.every(p=>valid(p)) && Array.isArray(f.yard) && f.yard.length===8 && f.yard.every((p,i)=>valid(p,25+i)) &&
    Array.isArray(f.stock) && (f.stock.length===goods.length||f.stock.length===goods.length-3) && f.stock.every(natural) && (f.ownedFences===undefined||Array.isArray(f.ownedFences)&&f.ownedFences.every(i=>natural(i)&&!!fences[i])) && (f.fence===undefined||natural(f.fence)&&!!fences[f.fence]) && (f.barnLevel===undefined||natural(f.barnLevel)&&f.barnLevel>=1&&f.barnLevel<=4);
}
export type FarmAction =
  | {type:'fence';style:number} | {type:'upgrade'}
  | {type:'plant';bed:number; id:number}
  | {type:'buy';id:number}
  | {type:'collect';area:'beds'|'yard';index:number}
  | {type:'expand'} | {type:'place';site:number}
  | {type:'make';recipe:number}
  | {type:'sell';id:number;amount:number};

// The wallet and farm are committed together. Timers continue off-screen without writes.
export function farmMove(wallet:Wallet,a:FarmAction,now:number):Wallet {
  if(!natural(now))return wallet;
  const old=wallet.farm??newFarm();
  const f:Farm={...old,beds:[...old.beds],yard:[...old.yard],stock:goods.map((_,i)=>old.stock[i]??0)};
  let coins=wallet.coins;
  switch(a.type) {
    case 'fence':
      if(!natural(a.style)||!fences[a.style])return wallet;
      const price=fencePrice(f,a.style);
      if(coins<price)return wallet;
      coins-=price;f.ownedFences=[...new Set([0,f.fence??0,...(f.ownedFences??[]),a.style])];
      f.fence=a.style;break;
    case 'upgrade': {
      const tier=f.barnLevel??1,cost=tier*100;
      if(tier>=4||coins<cost)return wallet;
      coins-=cost;f.barnLevel=tier+1;break;
    }
    case 'plant':
    case 'buy': {
      const info=catalog[a.id];
      if(!info || coins<info.cost)return wallet;
      const plant={id:a.id,readyAt:now+info.seconds*1000};
      if(a.type==='plant'){
        if(info.source!=='Seeds'||f.beds[a.bed]!==null)return wallet;
        f.beds[a.bed]=plant;
      }else{
        if(f.yard[a.id-25]!==null)return wallet;
        f.yard[a.id-25]=plant;
      }
      coins-=info.cost;
      break;
    }
    case 'collect': {
      const p=f[a.area][a.index];
      if(!p || now<p.readyAt)return wallet;
      const info=catalog[p.id];
      f.stock[p.id]++;
      f.xp+=info.xp;
      f[a.area][a.index]=a.area==='beds'?null:{id:p.id,readyAt:now+info.seconds*1000};
      break;
    }
    case 'place': {
      const locations=layout(f);
      if(!natural(a.site)||!sites[a.site]||locations.includes(a.site)||requiredLevel(sites[a.site])>level(f.xp)||coins<bedPrice)return wallet;
      f.locations=[...locations,a.site]; f.beds.push(null); coins-=bedPrice;
      break;
    }
    case 'expand': {
      if(f.locations)return wallet;
      const next=nextLand(f);
      if(!next || coins<next.cost)return wallet;
      coins-=next.cost;
      while(f.beds.length<next.beds)f.beds.push(null);
      break;
    }
    case 'make': {
      const recipe=recipes[a.recipe];
      if(!recipe || !recipe.needs.every(id=>f.stock[id]>0))return wallet;
      for(const id of recipe.needs)f.stock[id]--;
      f.stock[catalog.length+a.recipe]++;
      f.xp+=10;
      break;
    }
    case 'sell':
      if(!goods[a.id] || !natural(a.amount) || !a.amount || a.amount>f.stock[a.id])return wallet;
      f.stock[a.id]-=a.amount;
      coins+=goods[a.id].sell*a.amount;
      break;
  }
  return natural(coins) && validFarm(f) ? {...wallet,coins,farm:f} : wallet;
}
