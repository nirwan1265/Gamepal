import { expect, it } from 'vitest';
import { games } from '../data/games';
import { acceptInvite, invitedFirst, partySizes } from './party';

it('offers playable seat counts for every game door',()=>{
  for(const game of games) for(const size of partySizes(game)) {
    expect(Number.isInteger(size)).toBe(true);
    expect(size).toBeGreaterThanOrEqual(2);
    expect(size).toBeLessThanOrEqual(17);
  }
  expect(partySizes(games.find(g=>g.slug==='football')!)).toEqual([14]);
});
it('counts each guest once and carries the accepted guests into the lineup',()=>{
  const party={id:1,slug:'chess',capacity:2,members:['Dolma']};
  expect(acceptInvite(party,'Dolma')).toBe(party);
  const ready=acceptInvite(party,'You');
  expect(acceptInvite(ready,'Nima')).toBe(ready);
  expect(invitedFirst([{id:'Nima'},{id:'Dolma'}],'Dolma')[0].id).toBe('Dolma');
});
