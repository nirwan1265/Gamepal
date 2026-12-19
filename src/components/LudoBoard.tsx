import { boards, LudoLook, pieces, yards } from './ludo/LudoStyles';
import { useFocusEffect } from 'expo-router';
import { memo, useContext, useCallback, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { boardRules, COLORS, resolveMove, square, type BoardSize, type Ludo } from '../games/ludo/engine';
import { TRACK, SIX_TRACK, classicPoint, insideTile, position, sixPosition, sixTrackAngle, yardGrid, type Point } from '../games/ludo/board';
import { CardDragGesture, type CardDragPoint } from './CardDragGesture';
import type { LudoFrame } from './ludo/useLudoPlayback';
import { useTableDrag } from './useTableDrag';

export const LUDO_COLORS = ['#BD2626', '#187332', '#8F6B00', '#1D61BA', '#73429B', '#AE4F09'];
const fills = ['#ED4242', '#24AB42', '#FFD326', '#2686EE', '#A178D0', '#F29239'];

function tokenPoint(size: BoardSize, color: number, token: number, progress: number): Point {
  return size === 6 ? sixPosition(color, token, progress) : classicPoint(position(color, token, progress));
}

const BoardArt = memo(function BoardArt({ size, cell }: { size: BoardSize; cell: number }) {
  const { board } = useContext(LudoLook);
  const theme = boards[board];
  const slate = board === 'Slate';
  const palace = board === 'Palace';
  const six = size === 6;
  const { lane, finish, safe } = boardRules(size);
  const track = six ? SIX_TRACK : TRACK.map(classicPoint);
  function tile(key: string, [row, col]: Point, color: string, label = '', angle = 0) {
    return <View key={key} style={[s.tile, {
      left: (col - 0.5) * cell, top: (row - 0.5) * cell, width: cell, height: cell,
      backgroundColor: color, borderColor: theme.line, borderWidth: slate ? 1.5 : 0.75, borderRadius: slate ? cell * 0.22 : 0, transform: [{ rotate: `${angle}deg` }],
    }]}>
      <Text style={{ fontSize: cell * 0.65, color: color === theme.tile && palace ? '#ffdf92' : '#17261F', transform: [{ rotate: `${-angle}deg` }] }}>{label}</Text>
    </View>;
  }
  return <>
    {Array.from({ length: size }, (_, color) => {
      const { center: [row, col], side } = yardGrid(size, color);
      const outer = (six ? 3.6 : 6) * cell;
      const grid = side * cell;
      return <View key={color} style={[s.yard, {
        left: col * cell - outer / 2, top: row * cell - outer / 2,
        width: outer, height: outer, backgroundColor: fills[color], borderRadius: six ? outer / 2 : slate ? cell : 0,
        overflow: 'hidden', borderColor: palace ? theme.edge : slate ? theme.base : '#33443A',
        borderWidth: slate && !six ? cell * 0.25 : 1,
      }]}>
        {palace && <Image source={yards[color]} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="stretch" />}
        {board !== 'Original' ? <View testID={`ludo-yard-${color}`} style={{ width: grid, height: grid, flexDirection: 'row', flexWrap: 'wrap' }}>
          {[0,1,2,3].map(i => <View key={i} style={{ width: '50%', height: '50%', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: cell * 1.08, height: cell * 1.08, borderRadius: cell, backgroundColor: slate ? theme.tile : '#191124aa', borderColor: theme.edge, borderWidth: 1 }} />
          </View>)}
        </View> : <View testID={`ludo-yard-${color}`} style={[s.yardGrid, { width: grid, height: grid, borderColor: LUDO_COLORS[color] }]}>
          <View style={[s.yardDivider, { left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: LUDO_COLORS[color] }]} />
          <View style={[s.yardDivider, { top: '50%', left: 0, right: 0, height: 1, backgroundColor: LUDO_COLORS[color] }]} />
        </View>}
        {!six && <Text style={[s.yardName, palace && { color: '#fff4c1', backgroundColor: theme.base }, { fontSize: Math.max(10, cell * 0.45) }]}>{COLORS[color]}</Text>}
      </View>;
    })}
    {six && Array.from({ length: size }, (_, color) => {
      const { center: [row, col] } = yardGrid(size, color);
      const side = Math.abs(row - 10) < 1;
      const x = col + (side ? 2.45 * Math.sign(col - 10) : 0);
      const y = row + (side ? 0 : 2.2 * Math.sign(row - 10));
      return <Text key={`name${color}`} style={{
        position: 'absolute', left: (x - 1.5) * cell, top: (y - 0.35) * cell, width: 3 * cell,
        color: board === 'Original' ? '#17261F' : '#fff5dc', fontWeight: '800',
        textAlign: 'center', fontSize: Math.max(10, cell * 0.48), lineHeight: cell * 0.7,
        transform: [{ rotate: side ? '90deg' : '0deg' }],
      }}>{COLORS[color]}</Text>;
    })}
    {six && track.map((point,i)=>{
      const next=track[(i+1)%track.length];
      const dx=(next[1]-point[1])*cell,dy=(next[0]-point[0])*cell;
      const length=Math.hypot(dx,dy);
      return <View key={`link${i}`} style={{position:'absolute',left:(point[1]+next[1])*cell/2-length/2,top:(point[0]+next[0])*cell/2-cell*0.18,width:length,height:cell*0.36,backgroundColor:theme.tile,transform:[{rotate:`${Math.atan2(dy,dx)*180/Math.PI}deg`}]}}/>;
    })}
    {track.map((point,i)=>tile(`track${i}`,point,i%13===0 ? fills[Math.floor(i/13)] : theme.tile,safe.has(i) ? '★' : '',six ? sixTrackAngle(i) : 0))}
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

type BoardToken = { index: number; description: string; color: number; movable: boolean; inYard: boolean };

export function LudoBoard({ game, frame, movableTokens, onMove }: {
  game: Ludo;
  frame?: LudoFrame | null;
  movableTokens: readonly number[];
  onMove: (token: number) => void;
}) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { width: windowWidth } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [pressed, setPressed] = useState<number>();
  const landings = useRef(new Map<number, ComponentRef<typeof View>>());
  const dropTarget = useRef<ComponentRef<typeof View>>(null);
  const size = game.boardSize;
  const cell = (width || Math.min(560, Math.max(1, windowWidth - 32))) / (size === 6 ? 20 : 15);
  const { board, piece } = useContext(LudoLook);
  const sprites = pieces[piece];
  const diameter = cell * 0.96;
  const { lane, finish } = boardRules(size);
  const motion = frame?.motion;
  const placed = frame?.placed;
  const { source: dragged, position: dragPosition, move, drop, cancel } = useTableDrag<number>(
    movableTokens.length ? game : undefined, () => ref.current ?? undefined, dropTarget, { width: diameter, height: diameter },
  );
  const focusedToken = dragged ?? pressed;
  const current = game.players[game.current];
  const destinations = movableTokens.map(index => {
    const progress = resolveMove(game, index).steps.at(-1)!.to;
    const [row, col] = tokenPoint(size, current.color, index, progress);
    const angle = size === 4 ? 0 : progress < lane ? sixTrackAngle(square(current.color, progress, size)) : current.color * 60;
    return { index, row, col, angle };
  });

  useFocusEffect(useCallback(() => () => {
    cancel();
    setPressed(undefined);
  }, [cancel]));

  async function releaseToken(index: number, point?: CardDragPoint) {
    dropTarget.current = landings.current.get(index) ?? null;
    const release = await drop(index, point);
    const landing = destinations.find(destination => destination.index === index);
    if (!release || !landing) return;
    const { bounds } = release;
    const x = (release.point.x - bounds.x - bounds.w / 2) / cell;
    const y = (release.point.y - bounds.y - bounds.h / 2) / cell;
    if (insideTile(x, y, landing.angle)) onMove(index);
  }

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

  const stacks = new Map<string, { point: Point; tokens: BoardToken[] }>();
  game.players.forEach((player, seat) => player.tokens.forEach((progress, token) => {
    if (motion?.tokens.some(moving => moving.seat === seat && moving.token === token)) return;
    const square = placed?.seat === seat && placed.token === token ? placed.to : progress;
    const point = tokenPoint(size, player.color, token, square);
    const key = point.map(value => value.toFixed(3)).join(',');
    const description = `${COLORS[player.color]} token ${token + 1}, ${tokenLocation(square, lane, finish)}`;
    const piece = { index: token, description, color: player.color,
      movable: seat === game.current && movableTokens.includes(token), inYard: square === -1 };
    const stack = stacks.get(key);
    if (stack) stack.tokens.push(piece);
    else stacks.set(key, { point, tokens: [piece] });
  }));

  function tokenStyle(color: number, movable: boolean) {
    return {
      width: diameter,
      height: diameter,
      borderRadius: cell / 2,
      backgroundColor: sprites ? (movable ? '#ffdc6b99' : 'transparent') : LUDO_COLORS[color],
      borderWidth: movable ? 2 : 1,
      borderColor: movable ? '#FFF2B8' : sprites ? 'transparent' : '#24342A',
    };
  }

  function face(color: number, count = 1) {
    return <>
      {sprites && <Image source={sprites[color]} style={{ position: 'absolute', width: diameter * 0.88, height: diameter * 1.1, bottom: -1 }} />}
      {count > 1 && <Text style={[s.tokenText, { fontSize: cell * 0.5 }]}>+{count - 1}</Text>}
    </>;
  }

  return <View ref={ref} collapsable={false} testID="ludo-board" onLayout={event => {
    if (Platform.OS !== 'web') setWidth(event.nativeEvent.layout.width);
  }} style={[s.board, { backgroundColor: boards[board].base, borderRadius: size === 6 ? 999 : 3 }]}
    accessibilityLabel={`${size === 6 ? 'Six-arm' : 'Classic'} Ludo board. Tap a highlighted token or drag it to its destination.`}>
    <BoardArt size={size} cell={cell}/>
    <View pointerEvents="none" style={[s.printBorder, { borderColor: boards[board].edge, borderRadius: size === 6 ? 999 : 3 }]} />
    {destinations.map(({ index, row, col, angle }) => {
      const radians = angle * Math.PI / 180;
      const side = cell * (Math.abs(Math.cos(radians)) + Math.abs(Math.sin(radians)));
      const highlighted = focusedToken === index;
      return <View key={index} ref={node => {
        if (node) landings.current.set(index, node);
        else landings.current.delete(index);
      }} collapsable={false} pointerEvents="none" testID={highlighted ? 'ludo-drop-square' : undefined}
        style={[s.token, { left: col * cell - side / 2, top: row * cell - side / 2, width: side, height: side }]}>
        {highlighted && <View style={[s.destination, { width: cell, height: cell, transform: [{ rotate: `${angle}deg` }] }]} />}
      </View>;
    })}
    {[...stacks].map(([key, { point, tokens }]) => {
      const front = tokens.find(token => token.movable) ?? tokens[0];
      const style = [s.token, tokenStyle(front.color, front.movable), { left: (point[1] - 0.48) * cell, top: (point[0] - 0.48) * cell }];
      const label = face(front.color, tokens.length);
      const description = tokens.map(token => token.description).join('. ');
      if (!front.movable) return <Pressable key={key} accessible accessibilityLabel={description}
        style={({ pressed }) => [style, pressed && s.tokenGlow]}>{label}</Pressable>;

      const hitSize = front.inYard ? Math.max(diameter, yardGrid(size, front.color).side * cell / 2) : diameter;
      const tap = () => onMove(front.index);
      return <CardDragGesture key={key} enabled onTap={tap}
        onContact={active => setPressed(previous => active ? front.index : previous === front.index ? undefined : previous)}
        onDrag={point => move(front.index, point)} onEnd={point => void releaseToken(front.index, point)}
        style={[s.token, { left: point[1] * cell - hitSize / 2, top: point[0] * cell - hitSize / 2, width: hitSize, height: hitSize }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Move ${front.description}`}
          accessibilityHint={tokens.length > 1 ? 'Choose another stacked token using the move buttons below.' : undefined}
          onPress={tap} style={s.tokenTouch}>
          <View pointerEvents="none" testID={pressed === front.index ? 'ludo-token-glow' : undefined}
            style={[s.face, tokenStyle(front.color, true), pressed === front.index && s.tokenGlow, dragged === front.index && s.hidden]}>
            {label}
          </View>
        </Pressable>
      </CardDragGesture>;
    })}
    {motion?.tokens.map(({ seat, token, from, to }) => {
      const { color } = game.players[seat];
      const [startRow, startCol] = tokenPoint(size, color, token, from);
      const [endRow, endCol] = tokenPoint(size, color, token, to);
      return <Animated.View key={`${seat}-${token}`} accessible
        accessibilityLabel={`${COLORS[color]} token ${token + 1}, ${to === -1 ? 'returning to base' : `moving to ${tokenLocation(to, lane, finish)}`}`}
        style={[s.token, tokenStyle(color, false), {
          left: -0.48 * cell,
          top: -0.48 * cell,
          transform: [
            { translateX: motion.progress.interpolate({ inputRange: [0, 1], outputRange: [startCol * cell, endCol * cell] }) },
            { translateY: motion.progress.interpolate({ inputRange: [0, 1], outputRange: [startRow * cell, endRow * cell] }) },
          ],
        }]}>
        {face(color)}
      </Animated.View>;
    })}
    {dragged !== undefined && focusedToken === dragged && movableTokens.includes(dragged) &&
      <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        testID="ludo-token-preview" style={[s.token, s.tokenPreview, tokenStyle(current.color, true), s.tokenGlow,
          { transform: dragPosition.getTranslateTransform() }]}>
        {face(current.color)}
      </Animated.View>}
  </View>;
}

const s = StyleSheet.create({
  board: { width: '100%', maxWidth: 560, aspectRatio: 1, alignSelf: 'center', backgroundColor: '#CCE0DF', overflow: 'hidden' },
  yard: { position: 'absolute', borderWidth: 1, borderColor: '#33443A', alignItems: 'center', justifyContent: 'center' },
  yardGrid: { borderWidth: 1, backgroundColor: '#FFFDF6' },
  yardDivider: { position: 'absolute' },
  yardName: { position: 'absolute', bottom: 2, fontWeight: '800', color: '#17261F' },
  printBorder: { ...StyleSheet.absoluteFill, borderWidth: 2, borderColor: '#24443C' },
  tile: { position: 'absolute', borderWidth: 0.75, borderColor: '#38443C', alignItems: 'center', justifyContent: 'center' },
  token: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  face: { alignItems: 'center', justifyContent: 'center' },
  tokenTouch: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  tokenGlow: { borderColor: '#FFF9DA', shadowColor: '#FFE06B', shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  tokenPreview: { left: 0, top: 0, zIndex: 3 },
  hidden: { opacity: 0 },
  destination: { borderWidth: 2, borderColor: '#FFDB69', borderRadius: 3, backgroundColor: '#FFE889A0' },
  tokenText: { backgroundColor: '#17142f', borderRadius: 5, paddingHorizontal: 1, color: '#FFF', fontWeight: '900', textAlign: 'center' },
});
