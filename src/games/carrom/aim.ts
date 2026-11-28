import { firstDirectPiece } from './board';
import { radius, type Disc } from './engine';
import type { Point } from './controls';

/** Initial collision direction for a stationary, equal-shape circular piece.
 * Preview stops at the first cushion/contact; it does not promise a final pocket. */
export function aimPreview(discs:Disc[],origin:Point,angle:number) {
  const ux=Math.cos(angle),uy=Math.sin(angle);
  const wall=Math.min(ux>1e-9?(956-origin[0])/ux:ux< -1e-9?(44-origin[0])/ux:Infinity,
    uy>1e-9?(956-origin[1])/uy:uy< -1e-9?(44-origin[1])/uy:Infinity);
  const target=firstDirectPiece(discs,origin,angle,radius);
  if(!target)return {end:[origin[0]+ux*wall,origin[1]+uy*wall] as Point};
  const dx=target.x-origin[0],dy=target.y-origin[1],along=dx*ux+dy*uy;
  const combined=24+radius(target),perp=Math.max(0,dx*dx+dy*dy-along*along);
  const distance=along-Math.sqrt(Math.max(0,combined*combined-perp));
  const end:Point=[origin[0]+ux*distance,origin[1]+uy*distance];
  const direction:Point=[(target.x-end[0])/combined,(target.y-end[1])/combined];
  return {end,target,direction};
}
