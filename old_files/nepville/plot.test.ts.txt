import { expect,it } from 'vitest';
import { catalog, land, newFarm } from './farm';
import { bedAt, canWalk, farmCamera, groundAt, growth, plots, tendingPoint } from './plot';
import { cropMesh, orchardTree } from './plants';
import { fieldMesh, valleyMesh, yardMesh } from './valley';

it('shows four phases per crop and ripens exactly at the saved deadline',()=>{
  const start=1000;
  catalog.slice(0,25).forEach(({seconds},id)=>{
    const ms=seconds*1000,p={id,readyAt:start+ms};
    expect([0,.149,.15,.499,.5,.999,1,10].map(f=>growth(p,start+ms*f))).toEqual([0,0,1,1,2,2,3,3]);
  });
  expect(growth(newFarm().beds[0]!,0)).toBe(3);
});

it('keeps all beds accessible through expansion and places the farmer between crops',()=>{
  expect(plots).toHaveLength(25);
  for(const {beds} of land){
    plots.forEach((b,i)=>{
      expect(bedAt(b,beds)).toBe(i<beds?i:-1);
      for(const from of [{x:0,z:-10},{x:10,z:1},{x:-10,z:0},{x:0,z:10}]){
        const p=tendingPoint(from,i);
        expect(canWalk(p.x,p.z)).toBe(true);
        expect(Math.hypot(p.x-b.x,p.z-b.z)).toBeCloseTo(p.x===b.x?1:1.06);
      }
    });
  }
});

it('finds the same soil under the screen centre after orbit, zoom and resize',()=>{
  for(const [width,height] of [[900,430],[360,760]]){
    plots.forEach((p,i)=>{
      const cam=farmCamera(p,i*2.4,7+i*.4,.24+.03*i);
      const tapped=groundAt(cam,width/2,height/2,width,height)!;
      expect(bedAt(tapped,plots.length)).toBe(i);
    });
  }
});

it('builds complete 3D beds, grounded plants and an orchard without missing vertices',()=>{
  function check(mesh:Float32Array){
    expect(mesh.length).toBeGreaterThan(0);
    expect(mesh.length%33).toBe(0);
    expect(mesh.every(Number.isFinite)).toBe(true);
  }
  for(const mesh of [fieldMesh(25),valleyMesh(),yardMesh()])check(mesh);
  for(let i=0;i<4;i++)for(const ripe of [false,true])check(orchardTree(i,ripe));
  for(let id=0;id<25;id++){
    for(let stage=0;stage<4;stage++){
      const mesh=cropMesh(id,stage);
      check(mesh);
      let base=Infinity;
      for(let j=1;j<mesh.length;j+=11)base=Math.min(base,mesh[j]);
      expect(base).toBeLessThanOrEqual(0);
    }
  }
});
