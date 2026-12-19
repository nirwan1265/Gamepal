import { memo } from 'react';
import Svg, { Circle, G, Path, Rect, Text as Label } from 'react-native-svg';
import { cellPosition, type Board, type Jump } from '@/src/games/snakes/engine';
import { BOARD_WIDTH, CELL, connectionPath, squareCenter } from '@/src/games/snakes/paths';

export const themes = {
  Classic: { tiles: ['#fff8de','#61c6ed','#ffdc53','#73d6a5','#ff8c78'], ink: '#21193a', rail: '#462236', rung: '#ffb83e' },
  Midnight: { tiles: ['#10101b','#23253a','#151927','#313249'], ink: '#f6f3ff', rail: '#100b2d', rung: '#74edff' },
  Lagoon: { tiles: ['#bef4ef','#82dcd8','#e1f7ff','#9fe2fb'], ink: '#112c59', rail: '#332448', rung: '#ff9954' },
};
export type Theme = keyof typeof themes;
const scales = ['#ff4c56', '#8851ed', '#009c75', '#1672dd'];
export const snakeColor = (index: number) => scales[index % scales.length];
const outline = '#211739';

export function SnakeFace({ color }: { color: string }) {
  return <Svg width={32} height={30} viewBox="-16 -15 32 30">
    <Path d="M0 -7 V-12 l-3 -2 M0 -12 l3 -2" stroke="#e31945" strokeWidth={2} fill="none"/>
    <Path d="M-7 9 Q-16 1 -9 -6 Q0 -14 9 -6 Q16 1 7 9 Q0 13 -7 9" fill={color} stroke={outline} strokeWidth={1.8}/>
    <Path d="M-6 6 Q0 13 6 6 Q0 8 -6 6" fill="#fff698"/>
    {[-1,1].map(d => <G key={d}>
      <Circle cx={d*6} cy={0} r={4.2} fill="white" stroke={outline} strokeWidth={1.2}/>
      <Circle cx={d*5.6} cy={-1} r={2.4} fill={outline}/>
      <Circle cx={d*5.6-0.6} cy={-2} r={0.8} fill="white"/>
      <Circle cx={d*1.8} cy={-6} r={0.9} fill={outline}/>
    </G>)}
  </Svg>;
}

function Route({ jump, finish, theme, index }: { jump: Jump; finish: number; theme: Theme; index: number }) {
  const [x,y] = squareCenter(jump.from, finish);
  const [u,v] = squareCenter(jump.to, finish);
  const length = Math.hypot(u-x,v-y);
  if (jump.to > jump.from) {
    const steps = Math.round(length/14);
    const { rail, rung } = themes[theme];
    return <G transform={`translate(${x} ${y}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})`}>
      {[rail,rung].map((stroke,i) => <G key={stroke} stroke={stroke} strokeWidth={i ? 2.6 : 5.6} strokeLinecap="round">
        <Path d={`M0 -8 H${length} M0 8 H${length}`} />
        {Array.from({length:steps},(_,j) => <Path key={j} d={`M${(j+.5)*length/steps} -8 v16`} />)}
      </G>)}
    </G>;
  }
  // Offset both sides of the playback curve to form one tapered silhouette.
  const points = connectionPath(jump, finish);
  function edge(side: number) {
    return points.map(([px,py],i) => {
      const [a,b] = points[Math.max(0,i-1)];
      const [c,d] = points[Math.min(points.length-1,i+1)];
      const w = side * (1 - (i/(points.length-1))**3) / Math.hypot(c-a,d-b);
      return [px-(d-b)*w,py+(c-a)*w].join(',');
    });
  }
  const stripe = points.map(p => p.join(',')).join(' ');
  return <G>
    <Path d={`M${edge(7).join(' ')} L${edge(-7).reverse().join(' ')} Z`} fill={snakeColor(index)} stroke={outline} strokeWidth={2} strokeLinejoin="round"/>
    <Path d={'M'+stripe} fill="none" stroke="#fff37f" strokeWidth={4} strokeDasharray="5 9" strokeLinejoin="round"/>
    <Path d={'M'+edge(4).join(' ')} stroke="#fff" opacity={.45} strokeWidth={1.5} fill="none"/>
  </G>;
}

export const BoardArt = memo(function BoardArt({ board, theme }: { board: Board; theme: Theme }) {
  const { tiles, ink } = themes[theme];
  const cells = Array.from({ length: board.finish }, (_,i) => cellPosition(i+1,board.finish));
  // Prefer the top-left corner, switching sides where a route crosses the number.
  const tracks = board.jumps.flatMap(jump => {
    const points = connectionPath(jump, board.finish);
    if (jump.from > jump.to) return points;
    const [[x,y],[u,v]] = points;
    const count = Math.ceil(Math.hypot(u-x,v-y)/7);
    return Array.from({length:count+1},(_,i) => [x+(u-x)*i/count,y+(v-y)*i/count]);
  });
  return <Svg width={BOARD_WIDTH} height={board.finish/10*CELL}>
    {cells.map(([x,y],i) => <Rect key={i} x={x*CELL} y={y*CELL} width={CELL} height={CELL}
      fill={tiles[(x+2*y)%tiles.length]} stroke={outline} strokeOpacity={.35} strokeWidth={1}/>)}
    {board.jumps.map((jump,index) => <Route key={jump.from} {...{jump,index,theme}} finish={board.finish}/>)}
    {cells.map(([x,y],i) => {
      const digits = String(i+1);
      const top = y*CELL+2;
      const left = x*CELL+2;
      const width = digits.length*8+2;
      const near = tracks.filter(([a,b])=>Math.abs(b-top-7)<16 && a>left-10 && a<left+CELL+10);
      const overlap = (start:number) => near.filter(([a])=>a>start-9 && a<start+width+9).length;
      const right = left+CELL-width-4;
      const start = overlap(left)>overlap(right) ? right : left;
      return <G key={i}>
        {!!overlap(start) && <Rect x={start} y={top} width={width} height={15} rx={3} fill={tiles[(x+2*y)%tiles.length]}/>}
        <Label x={start+1} y={top+12} fontFamily="sans-serif" fontSize={14} fontWeight="bold" fill={ink}>{digits}</Label>
      </G>;
    })}
  </Svg>;
});
