// 15×15 board. Rotate the first arm clockwise for the shared 52-square ring.
export type Point = [number, number];
export function rotate([row,col]: Point, times: number): Point {
  for(let i=0;i<times;i++) [row,col]=[col,14-row];
  return [row,col];
}
const arm: Point[] = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8]];
export const TRACK=Array.from({length:4},(_,i)=>arm.map(p=>rotate(p,i))).flat();
export function position(color: number, token: number, progress: number): Point {
  if(progress===-1) return rotate([2+Math.floor(token/2)*2,2+(token%2)*2],color);
  if(progress<=50) return TRACK[(color*13+progress)%52];
  if(progress<56) return rotate([7,progress-50],color);
  return rotate([7,6],color);
}
