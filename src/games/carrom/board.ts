import { localPoint, type Point } from './controls';

// Drawing and rule geometry share these coordinates (1,000-unit board).
export const BASELINE = { start: 180, end: 820, inner: 826, outer: 874, centre: 850 };
export const ARROWS: [Point, Point][] = [
  [[95, 95], [325, 325]], [[905, 95], [675, 325]],
  [[95, 905], [325, 675]], [[905, 905], [675, 675]],
];
export const CARROM_RULES = {
  id: 'owner-carrom-v2',
  protectOwnBaselineAndArrows: true,
} as const;

export function segmentDistance(p: Point, a: Point, b: Point) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));
  return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);
}

// The two arrows nearest the current player rotate with their baseline.
export function protectedPiece(point: Point, pieceRadius: number, side: number) {
  const p=localPoint(point,side);
  return p[1]+pieceRadius>=BASELINE.inner || ARROWS.slice(2).some(([a,b])=>segmentDistance(p,a,b)<=pieceRadius+1);
}

/** First straight-line contact, including striker radius; a cushion/other piece
 * first makes a subsequent protected-piece contact an indirect shot. */
export function firstDirectPiece<T extends {x:number;y:number;pocketed:boolean}>(
  pieces: T[], origin: Point, angle: number, pieceRadius: (d:T)=>number,
): T | undefined {
  const ux=Math.cos(angle),uy=Math.sin(angle),r=24;
  const walls=[ux>1e-9?(980-r-origin[0])/ux:ux< -1e-9?(20+r-origin[0])/ux:Infinity,
    uy>1e-9?(980-r-origin[1])/uy:uy< -1e-9?(20+r-origin[1])/uy:Infinity];
  let nearest=Math.min(...walls),first:T|undefined;
  for(const d of pieces){
    if(d.pocketed)continue;
    const dx=d.x-origin[0],dy=d.y-origin[1],along=dx*ux+dy*uy;
    const perpendicular2=Math.max(0,dx*dx+dy*dy-along*along),sum=r+pieceRadius(d);
    if(along<0||perpendicular2>sum*sum)continue;
    const distance=along-Math.sqrt(sum*sum-perpendicular2);
    if(distance>=0&&distance<nearest){nearest=distance;first=d;}
  }
  return first;
}
