export type Point = [number,number];
export function localPoint([x,y]:Point,side:number):Point {
  for(let i=0;i<side;i++) [x,y]=[y,1000-x];
  return [x,y];
}
export function baselineOffset(point:Point,side:number){return Math.max(0,Math.min(1,(localPoint(point,side)[0]-180)/640));}
export function backwardPower(dx:number,dy:number,angle:number){return Math.max(0,Math.min(1,(-dx*Math.cos(angle)-dy*Math.sin(angle))/100));}
export function strikerDragMode(dx:number,dy:number,side:number):'place'|'pull'|undefined {
  if(Math.hypot(dx,dy)<7)return undefined;
  const tangent=side%2===0?Math.abs(dx):Math.abs(dy);
  const normal=side%2===0?Math.abs(dy):Math.abs(dx);
  return tangent>normal*1.4?'place':'pull';
}
