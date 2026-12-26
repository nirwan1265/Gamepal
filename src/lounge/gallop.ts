// Gamepal arcade sprint. Time is in seconds, distance in metres.
export const course = {
  id:'highland-gallop-v1', x:42, start:128, length:98, speed:7,
  hurdles:[14,34,49,68,86], jump:1, stumble:.85, countdown:3,
  rivals:[14.7,15.55],
};
export const newRace = () => ({time:-course.countdown, jumped:-10, delay:0, checked:0, cleared:0});
export type Race = ReturnType<typeof newRace>;
export const finishTime = (r:Race) => course.length/course.speed+r.delay;
export const finished = (r:Race) => r.time>=finishTime(r);
export const placing = (r:Race) => 1+course.rivals.filter(t=>t<finishTime(r)).length;
export function jump(r:Race) {
  if(r.time>=0 && !finished(r) && r.time-r.jumped>=course.jump)r.jumped=r.time;
}
function lift(age:number){
  return Math.max(0,4*age*(course.jump-age));
}
export function tickRace(r:Race,dt:number){
  if(finished(r))return;
  r.time+=Math.max(0,dt);
  while(r.checked<course.hurdles.length){
    const crossing=course.hurdles[r.checked]/course.speed+r.delay;
    if(crossing>r.time)break;
    if(lift(crossing-r.jumped)>.65)r.cleared++;
    else r.delay+=course.stumble;
    r.checked++;
  }
  r.time=Math.min(finishTime(r),r.time);
}
export function runnerAt(r:Race,lane=0){
  const speed=lane===0?course.speed:course.length/course.rivals[lane<0?0:1];
  const distance=Math.min(course.length,Math.max(0,(r.time-(lane===0?r.delay:0))*speed,
    lane===0 && r.checked?course.hurdles[r.checked-1]:0));
  const height=lane===0?lift(r.time-r.jumped):
    Math.max(...course.hurdles.map(h=>lift((distance-h)/speed+.5)));
  return {x:course.x+lane*3,z:course.start+distance,height,distance};
}
