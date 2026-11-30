import {describe,it,expect} from 'vitest';
import {createCarrom,launch,resting,settle,strikerPosition,type Disc} from './engine';
import {CarromSimulation} from './physics';
const pot=(ds:Disc[],ids:string[])=>ds.map(d=>({...d,pocketed:d.pocketed||ids.includes(d.id)}));
describe('Carrom rules and physics',()=>{
  it('racks 19 pieces, maps opposite singles and doubles seats',()=>{
    const g=createCarrom(['A','B']);expect(g.discs).toHaveLength(19);
    expect(g.discs.filter(d=>d.kind==='white')).toHaveLength(9);
    expect(strikerPosition({...g,current:1},.5)).toEqual([500,150]);
    expect(strikerPosition({...createCarrom(['A','B','C','D']),current:1},.5)).toEqual([150,500]);
    expect(()=>createCarrom(['A','B','C'])).toThrow();
  });
  it('breaks a rack, conserves pieces and settles without invalid positions',()=>{
    const g=createCarrom(['A','B']);let ds=launch(g,.5,-Math.PI/2,.8);const sim=new CarromSimulation(ds);
    for(let i=0;i<3600&&!resting(ds);i++){sim.tick();ds=sim.snapshot();}
    expect(resting(ds)).toBe(true);expect(ds).toHaveLength(20);
    expect(ds.every(d=>Number.isFinite(d.x)&&Number.isFinite(d.y))).toBe(true);
    expect(ds.some(d=>d.kind!=='striker'&&Math.hypot(d.x-500,d.y-500)>120)).toBe(true);
    expect(settle(g,ds).discs).toHaveLength(19);
  });
  it('pockets near corner holes and rebounds off cushions',()=>{
    const d:Disc={id:'test',kind:'white',x:41,y:41,vx:10,vy:10,pocketed:false};
    const hole=new CarromSimulation([d]);hole.tick();expect(hole.snapshot()[0].pocketed).toBe(true);
    const wall=new CarromSimulation([{...d,x:42,y:500,vx:-100}]);for(let i=0;i<12;i++)wall.tick();expect(wall.snapshot()[0].vx).toBeGreaterThan(0);
  });
  it('retains own-pocket turn and rotates doubles through all seats',()=>{
    const g=createCarrom(['A','B','C','D']);expect(settle(g,pot(g.discs,['man-0'])).current).toBe(0);
    expect(settle(g,g.discs).current).toBe(1);expect(settle({...g,current:3},g.discs).current).toBe(0);
    expect(settle(g,pot(g.discs,['man-1'])).current).toBe(1);
  });
  it('attributes retained gotis to the shooter and clears attribution when a due is paid', () => {
    const first = createCarrom(['A', 'B', 'C', 'D']);
    const mixed = settle(first, pot(first.discs, ['man-0', 'man-1']));
    expect(mixed.current).toBe(1);
    expect(mixed.discs.filter(d => d.pocketed).map(d => d.pocketedBy)).toEqual([0, 0]);

    const partnerTurn = settle(mixed, mixed.discs);
    const own = settle(partnerTurn, pot(partnerTurn.discs, ['man-2']));
    expect(own.discs.find(d => d.id === 'man-2')?.pocketedBy).toBe(2);
    const striker: Disc = { id: 'striker', kind: 'striker', x: 40, y: 40, vx: 0, vy: 0, pocketed: true };
    const foul = settle(own, [...pot(own.discs, ['man-4']), striker]);
    expect(foul.discs.find(d => d.id === 'man-0')).toMatchObject({ pocketed: false });
    expect(foul.discs.find(d => d.id === 'man-0')?.pocketedBy).toBeUndefined();
    expect(foul.discs.find(d => d.id === 'man-4')?.pocketedBy).toBeUndefined();
    expect(foul.discs.filter(d => d.pocketed).map(d => d.pocketedBy)).toEqual([0, 2]);
    expect(own.discs.find(d => d.id === 'man-0')?.pocketedBy).toBe(0);
  });
  it('requires prior own piece, then covers queen same or next shot',()=>{
    const g=createCarrom(['A','B']);const early=settle(g,pot(g.discs,['queen']));
    expect(early.queen).toBe('board');expect(early.discs.find(d=>d.id==='queen')!.pocketed).toBe(false);
    const eligible=settle(g,pot(g.discs,['man-0']));
    const pending=settle(eligible,pot(eligible.discs,['queen']));expect(pending.queen).toBe('pending');expect(pending.current).toBe(0);
    expect(settle(pending,pot(pending.discs,['man-2'])).queen).toBe('covered');
    expect(settle(pending,pending.discs).queen).toBe('board');
    expect(settle(eligible,pot(eligible.discs,['queen','man-2'])).queen).toBe('covered');
  });
  it('returns pieces on striker foul, carries unpaid due, and clears it later',()=>{
    const g=createCarrom(['A','B']);const striker:Disc={id:'striker',kind:'striker',x:40,y:40,vx:0,vy:0,pocketed:true};
    const foul=settle(g,[...g.discs,striker]);expect(foul.due[0]).toBe(1);expect(foul.current).toBe(1);
    const paid=settle({...foul,current:0},pot(foul.discs,['man-0']));expect(paid.due[0]).toBe(0);expect(paid.discs.find(d=>d.id==='man-0')!.pocketed).toBe(false);
    const own=settle(g,pot(g.discs,['man-0']));const returned=settle(own,[...pot(own.discs,['man-2']),striker]);
    expect(returned.discs.filter(d=>d.kind==='white'&&d.pocketed)).toHaveLength(0);
  });
  it('awards cleared board, early-last-piece loss, and opponent-last loss',()=>{
    const g=createCarrom(['A','B']);const whites=g.discs.filter(d=>d.kind==='white').map(d=>d.id);
    expect(settle(g,pot(g.discs,whites)).winner).toBe(1);
    const covered={...g,queen:'covered' as const,queenTeam:0,discs:pot(g.discs,['queen'])};
    const win=settle(covered,pot(covered.discs,whites));expect(win.winner).toBe(0);expect(win.points).toBe(12);
    expect(settle(g,pot(g.discs,g.discs.filter(d=>d.kind==='black').map(d=>d.id))).winner).toBe(1);
  });
  it('rejects overlapping placement and invalid power',()=>{
    const g=createCarrom(['A','B']);g.discs[0].x=500;g.discs[0].y=850;
    expect(()=>launch(g,.5,0,.5)).toThrow();expect(()=>launch(g,0,0,2)).toThrow();
  });
});
