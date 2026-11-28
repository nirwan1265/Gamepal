import {describe,it,expect} from 'vitest';
import {backwardPower,baselineOffset,strikerDragMode} from './controls';
describe('Direct striker controls',()=>{
  it('projects pulls opposite the locked aim for every seat',()=>{
    expect(backwardPower(0,100,-Math.PI/2)).toBe(1);
    expect(backwardPower(-100,0,0)).toBe(1);
    expect(backwardPower(0,-100,Math.PI/2)).toBe(1);
    expect(backwardPower(100,0,Math.PI)).toBe(1);
    expect(backwardPower(0,-100,-Math.PI/2)).toBe(0);
    expect(backwardPower(0,0,1)).toBe(0);
  });
  it('maps baseline endpoints for all four orientations and clamps',()=>{
    expect(baselineOffset([180,850],0)).toBe(0);expect(baselineOffset([820,850],0)).toBe(1);
    expect(baselineOffset([150,180],1)).toBe(0);expect(baselineOffset([820,150],2)).toBe(0);
    expect(baselineOffset([850,820],3)).toBe(0);expect(baselineOffset([999,850],0)).toBe(1);
  });
  it('separates sliding from pulling after a movement threshold',()=>{
    expect(strikerDragMode(3,2,0)).toBeUndefined();expect(strikerDragMode(80,5,0)).toBe('place');
    expect(strikerDragMode(5,80,0)).toBe('pull');expect(strikerDragMode(5,80,1)).toBe('place');
    expect(strikerDragMode(-80,5,1)).toBe('pull');
  });
});
