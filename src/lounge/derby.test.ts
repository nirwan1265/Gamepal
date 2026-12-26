import { describe, expect, it } from 'vitest';
import { advance, boost, finish, leap, newRider, rails } from './derby';

describe('Highland Derby',()=>{
  it('rewards a timed inside jump and allows an outside bypass',()=>{
    for(const [lane,timed,clears,stumbles] of [[.2,true,1,false],[.2,false,0,true],[.88,false,0,false]] as const){
      const rider=newRider(lane);
      rider.distance=rails[0]-4;
      if(timed)leap(rider);
      while(!rider.next)advance(rider,1/60);
      expect(rider.cleared).toBe(clears);
      expect(rider.stumble>0).toBe(stumbles);
    }
  });
  it('consumes a burst after two clean jumps and stops at the finish',()=>{
    const rider=newRider(.2);
    for(const rail of rails.slice(0,2)){
      rider.distance=rail-4;
      leap(rider);
      for(let i=0;i<60;i++)advance(rider,1/60);
    }
    boost(rider);
    expect(rider.clean).toBe(0);
    expect(rider.burst).toBeGreaterThan(0);
    while(rider.distance<finish)advance(rider,1/60);
    const time=rider.time;
    advance(rider,1);
    expect(rider.time).toBe(time);
  });
});
