import { memo, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { boardRules, COLORS, type BoardSize, type Ludo } from '../games/ludo/engine';
import { TRACK, SIX_TRACK, position, rotate, sixPosition, sixYard, type Point } from '../games/ludo/board';
import type { LudoFrame } from './ludo/useLudoPlayback';

export const LUDO_COLORS = ['#BD2626', '#187332', '#967000', '#1D61BA', '#73429B', '#AE4F09'];
const fills = ['#ED4242', '#24AB42', '#FFD326', '#2686EE', '#A178D0', '#F29239'];

function classicPoint(point: Point): Point {
  const [row, col] = rotate(point, 3);
  return [row + 0.5, col + 0.5];
}

function tokenPoint(size: BoardSize, color: number, token: number, progress: number): Point {
  return size === 6 ? sixPosition(color, token, progress) : classicPoint(position(color, token, progress));
}

const BoardArt = memo(function BoardArt({ size, cell }: { size: BoardSize; cell: number }) {
  const six = size === 6;
  const { lane, finish, safe } = boardRules(size);
  const track = six ? SIX_TRACK : TRACK.map(classicPoint);
  function tile(key: string, [row, col]: Point, color: string, label = '', angle = 0) {
    return <View key={key} style={[s.tile, {
      left: (col - 0.5) * cell, top: (row - 0.5) * cell, width: cell, height: cell,
      backgroundColor: color, transform: [{ rotate: `${angle}deg` }],
    }]}>
      <Text style={{ fontSize: cell * 0.65, color: '#17261F', transform: [{ rotate: `${-angle}deg` }] }}>{label}</Text>
    </View>;
  }
  return <>
    {Array.from({length:size},(_,color)=>{
      const center=six ? sixYard(color) : rotate([2.5,2.5],(color+3)%4).map(v=>v+0.5) as Point;
      const size=six ? 3.5 : 6;
      return <View key={color} style={{position:'absolute',left:(center[1]-size/2)*cell,top:(center[0]-size/2)*cell,width:size*cell,height:size*cell,backgroundColor:fills[color],borderRadius:six ? size*cell/2 : 0,borderWidth:1,borderColor:'#33443A',alignItems:'center',justifyContent:'center'}}><View style={{width:'72%',height:'72%',borderRadius:cell*0.6,backgroundColor:'#FFF'}}/><Text style={{position:'absolute',bottom:2,fontSize:Math.max(9,cell*0.45),fontWeight:'800',color:'#17261F'}}>{COLORS[color]}</Text></View>;
    })}
    {Array.from({ length: size }, (_, color) => Array.from({ length: 4 }, (_, token) => {
      const [row, col] = tokenPoint(size, color, token, -1);
      return <View key={`pad${color}-${token}`} style={[s.yardPad, {
        left: (col - 0.42) * cell, top: (row - 0.42) * cell, width: 0.84 * cell, height: 0.84 * cell,
        borderColor: LUDO_COLORS[color], backgroundColor: fills[color] + '28',
      }]} />;
    }))}
    {six && track.map((point,i)=>{
      const next=track[(i+1)%track.length];
      const dx=(next[1]-point[1])*cell,dy=(next[0]-point[0])*cell;
      const length=Math.hypot(dx,dy);
      return <View key={`link${i}`} style={{position:'absolute',left:(point[1]+next[1])*cell/2-length/2,top:(point[0]+next[0])*cell/2-cell*0.18,width:length,height:cell*0.36,backgroundColor:'#FFFDF6',transform:[{rotate:`${Math.atan2(dy,dx)*180/Math.PI}deg`}]}}/>;
    })}
    {track.map((point,i)=>tile(`track${i}`,point,i%13===0 ? fills[Math.floor(i/13)] : '#FFFDF6',safe.has(i) ? '★' : '',six ? Math.floor(((i+8)%78)/13)*60 : 0))}
    {Array.from({length:size},(_,color)=>Array.from({length:finish-lane},(_,j)=>tile(`lane${color}-${j}`,tokenPoint(size, color, 0, lane+j),fills[color],'',six ? color*60 : 0)))}
    {!six && <View style={{position:'absolute',left:6*cell,top:6*cell,width:3*cell,height:3*cell,borderTopWidth:1.5*cell,borderRightWidth:1.5*cell,borderBottomWidth:1.5*cell,borderLeftWidth:1.5*cell,borderTopColor:fills[2],borderRightColor:fills[3],borderBottomColor:fills[0],borderLeftColor:fills[1]}}/>}
    {six && <View style={{position:'absolute',left:8.3*cell,top:8.3*cell,width:3.4*cell,height:3.4*cell,borderRadius:2*cell,backgroundColor:'#FFF5CB',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:cell*0.6,fontWeight:'800'}}>HOME</Text></View>}
  </>;
});

function tokenLocation(progress: number, lane: number, finish: number): string {
  if (progress === -1) return 'base';
  if (progress === finish) return 'home';
  if (progress >= lane) return `home lane ${progress - lane + 1}`;
  return `track ${progress + 1}`;
}

export function LudoBoard({ game, frame }: { game: Ludo; frame?: LudoFrame | null }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const size = game.boardSize;
  const cell = (width || Math.min(560, Math.max(1, windowWidth - 32))) / (size === 6 ? 20 : 15);
  const { lane, finish } = boardRules(size);
  const motion = frame?.motion;
  const placed = frame?.placed;

  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || !ref.current) return;
    // Measure the rendered board before choosing pixel endpoints for the animation.
    const element = ref.current as unknown as HTMLElement;
    const measure = () => setWidth(element.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const stacks = new Map<string, { point: Point; labels: string[]; descriptions: string[]; color: number; active: boolean }>();
  game.players.forEach((player, seat) => player.tokens.forEach((progress, token) => {
    if (motion?.tokens.some(moving => moving.seat === seat && moving.token === token)) return;
    const square = placed?.seat === seat && placed.token === token ? placed.to : progress;
    const point = tokenPoint(size, player.color, token, square);
    const key = point.map(value => value.toFixed(3)).join(',');
    const label = `${COLORS[player.color][0]}${token + 1}`;
    const description = `${COLORS[player.color]} token ${token + 1}, ${tokenLocation(square, lane, finish)}`;
    const stack = stacks.get(key);
    if (stack) {
      stack.labels.push(label);
      stack.descriptions.push(description);
    } else {
      stacks.set(key, { point, labels: [label], descriptions: [description], color: player.color, active: seat === game.current });
    }
  }));

  function tokenStyle(color: number, active: boolean) {
    return {
      width: cell * 0.96,
      height: cell * 0.96,
      borderRadius: cell / 2,
      borderWidth: active ? 2 : 1,
      borderColor: active ? '#101C15' : LUDO_COLORS[color],
    };
  }

  function tokenText(label: string, color: number) {
    return <Text adjustsFontSizeToFit numberOfLines={2} style={[s.tokenText, {
      fontSize: cell * 0.44, color: LUDO_COLORS[color],
    }]}>{label}</Text>;
  }

  return <View ref={ref} onLayout={event => {
    if (Platform.OS !== 'web') setWidth(event.nativeEvent.layout.width);
  }} style={[s.board, { borderRadius: size === 6 ? 999 : 3 }]}
    accessibilityLabel={`${size === 6 ? 'Six-arm' : 'Classic'} Ludo board. Stars protect tokens. Full token positions and move controls below.`}>
    <BoardArt size={size} cell={cell}/>
    <View pointerEvents="none" style={[s.printBorder, { borderRadius: size === 6 ? 999 : 3 }]} />
    {[...stacks].map(([key, stack]) => <View key={key}
      accessibilityLabel={stack.descriptions.join('. ')} accessible
      style={[s.token, tokenStyle(stack.color, stack.active), {
        left: (stack.point[1] - 0.48) * cell,
        top: (stack.point[0] - 0.48) * cell,
      }]}>
      {tokenText(stack.labels.length > 1 ? `${stack.labels[0]} +${stack.labels.length - 1}` : stack.labels[0], stack.color)}
    </View>)}
    {motion?.tokens.map(({ seat, token, from, to }) => {
      const { color } = game.players[seat];
      const [startRow, startCol] = tokenPoint(size, color, token, from);
      const [endRow, endCol] = tokenPoint(size, color, token, to);
      return <Animated.View key={`${seat}-${token}`} accessible
        accessibilityLabel={`${COLORS[color]} token ${token + 1}, ${to === -1 ? 'returning to base' : `moving to ${tokenLocation(to, lane, finish)}`}`}
        style={[s.token, tokenStyle(color, true), {
          left: -0.48 * cell,
          top: -0.48 * cell,
          transform: [
            { translateX: motion.progress.interpolate({ inputRange: [0, 1], outputRange: [startCol * cell, endCol * cell] }) },
            { translateY: motion.progress.interpolate({ inputRange: [0, 1], outputRange: [startRow * cell, endRow * cell] }) },
          ],
        }]}>
        {tokenText(`${COLORS[color][0]}${token + 1}`, color)}
      </Animated.View>;
    })}
  </View>;
}

const s = StyleSheet.create({
  board: { width: '100%', maxWidth: 560, aspectRatio: 1, alignSelf: 'center', backgroundColor: '#CCE0DF', overflow: 'hidden' },
  yardPad: { position: 'absolute', borderRadius: 999, borderWidth: 1 },
  printBorder: { ...StyleSheet.absoluteFill, borderWidth: 2, borderColor: '#24443C' },
  tile: { position: 'absolute', borderWidth: 0.75, borderColor: '#38443C', alignItems: 'center', justifyContent: 'center' },
  token: { position: 'absolute', backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' },
  tokenText: { fontWeight: '900', textAlign: 'center' },
});
