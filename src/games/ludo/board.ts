// 15×15 board. Rotate the first arm clockwise for the shared 52-square ring.
export type Point = [number, number];
export function rotate([row,col]: Point, times: number): Point {
  for(let i=0;i<times;i++) [row,col]=[col,14-row];
  return [row,col];
}
export function classicPoint(point: Point): Point {
  const [row, col] = rotate(point, 3);
  return [row + 0.5, col + 0.5];
}

export function yardGrid(size: 4 | 6, color: number) {
  return {
    center: size === 6 ? sixYard(color) : classicPoint(rotate([2.5, 2.5], color)),
    side: size === 6 ? 2.2 : 4.2,
  };
}

export function yardSlot(size: 4 | 6, color: number, token: number): Point {
  const { center: [row, col], side } = yardGrid(size, color);
  return [row + (token < 2 ? -1 : 1) * side / 4, col + (token % 2 ? 1 : -1) * side / 4];
}
const arm: Point[] = [[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8]];
export const TRACK=Array.from({length:4},(_,i)=>arm.map(p=>rotate(p,i))).flat();
export function position(color: number, token: number, progress: number): Point {
  if (progress === -1) {
    const [row, col] = yardSlot(4, color, token);
    return rotate([row - 0.5, col - 0.5], 1);
  }
  if(progress<=50) return TRACK[(color*13+progress)%52];
  if(progress<56) return rotate([7,progress-50],color);
  return rotate([7,6],color);
}

// Six-arm Gamepal variant: 13 cells per arm; same entry and lane geometry.
// Coordinates use a 20×20 canvas, with clockwise travel along each U-shaped arm.
function radial(x:number, y:number, sector:number): Point {
  const a=sector*Math.PI/3;
  return [10+x*Math.sin(a)-y*Math.cos(a),10+x*Math.cos(a)+y*Math.sin(a)];
}
const sixArm: Point[] = [
  ...Array.from({length:6},(_,i)=>[-1,3+i] as Point), [0,8],
  ...Array.from({length:6},(_,i)=>[1,8-i] as Point),
];
const sixRaw=Array.from({length:6},(_,i)=>sixArm.map(([x,y])=>radial(x,y,i))).flat();
export const SIX_TRACK=[...sixRaw.slice(8),...sixRaw.slice(0,8)];
export const sixTrackAngle = (index: number) => Math.floor(((index + 8) % SIX_TRACK.length) / 13) * 60;

export function insideTile(x: number, y: number, angle: number): boolean {
  const radians = angle * Math.PI / 180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  return Math.abs(x * cos + y * sin) <= 0.5 && Math.abs(y * cos - x * sin) <= 0.5;
}

export function sixPosition(color:number, token:number, progress:number): Point {
  if (progress === -1) return yardSlot(6, color, token);
  if(progress<77) return SIX_TRACK[(color*13+progress)%78];
  return radial(0,82-progress+2,color);
}
export function sixYard(color:number): Point {
  const a=(color*60+30)*Math.PI/180;
  return [10-5.8*Math.cos(a),10+5.8*Math.sin(a)];
}
