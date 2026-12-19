import { createContext, useContext } from 'react';
import { pieces } from '../ludo/LudoStyles';
import { LUDO_COLORS } from '../LudoBoard';
import { Animated, Pressable, StyleSheet, Image, View } from 'react-native';
import { squareCenter, type Point } from '@/src/games/snakes/paths';
import { CardDragGesture, type CardDragPoint } from '../CardDragGesture';
import type { Frame } from './useTurnPlayback';

export const playerColors = LUDO_COLORS;
export const PieceStyle = createContext<keyof typeof pieces>('Pawn');
export const TOKEN_SIZE = { width: 24, height: 24 };

export function TokenFace({ seat, glowing }: { seat: number; glowing?: boolean }) {
  const sprites = pieces[useContext(PieceStyle)];
  return <View style={[styles.piece, sprites ? { borderWidth: 0 } : { backgroundColor: playerColors[seat] }, glowing && styles.glow]}
    testID={glowing ? 'snakes-token-glow' : undefined}>
    {sprites && <Image source={sprites[seat]} style={{width: 29, height: 32}} resizeMode="contain"/>}
  </View>;
}

type ManualToken = {
  seat: number;
  held: boolean;
  dragged: boolean;
  onContact: (held: boolean) => void;
  onDrag: (point: CardDragPoint) => void;
  onDrop: (point?: CardDragPoint) => void;
  onMove: () => void;
};
function pieceTransform(path: Point[], progress: Animated.Value) {
  const distances = [0];
  for (let i = 1; i < path.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  }
  const total = distances[distances.length - 1];
  const inputRange = distances.map(d => d / total);
  return [
    { translateX: progress.interpolate({ inputRange, outputRange: path.map(([x]) => x) }) },
    { translateY: progress.interpolate({ inputRange, outputRange: path.map(([, y]) => y) }) },
  ];
}

export function Pieces({ names, positions, finish, motion, manual }: {
  names: string[];
  positions: number[];
  finish: number;
  motion?: Frame['motion'];
  manual?: ManualToken;
}) {
  return positions.map((square, seat) => {
    const [x, y] = squareCenter(square, finish);
    const stack = positions.flatMap((other, i) => other === square ? [i] : []);
    const slot = stack.indexOf(seat);
    const [shiftX, shiftY] = square === 0 ? [seat * 40, 0] : stack.length === 1 ? [0, 0] : [slot % 2 * 22 - 11, stack.length > 2 ? Math.floor(slot / 2) * 18 - 9 : 0];
    const move = motion?.moves.find(entry => entry.seat === seat);
    const path = move && square === 0 ? [[x+shiftX,y] as Point, ...move.path.slice(1)] : move?.path;
    const label = `${names[seat]} token, ${square === 0 ? 'start' : `square ${square}`}`;
    const position = { left: x + shiftX - TOKEN_SIZE.width / 2, top: y + shiftY - TOKEN_SIZE.height / 2 };
    if (manual?.seat === seat) return <CardDragGesture key={seat} enabled onTap={manual.onMove} onContact={manual.onContact}
      onDrag={manual.onDrag} onEnd={manual.onDrop}
      style={[styles.touch, { left: x + shiftX - 22, top: y + shiftY - 22 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={manual.onMove} testID={`snakes-token-${seat}`}
        style={[styles.hitArea, manual.dragged && styles.hidden]}>
        <TokenFace seat={seat} glowing={manual.held} />
      </Pressable>
    </CardDragGesture>;

    if (!motion || !path) return <Pressable key={seat} accessible accessibilityLabel={label} testID={`snakes-token-${seat}`}
      style={[styles.position, position]}>
      {({ pressed }) => <TokenFace seat={seat} glowing={pressed} />}
    </Pressable>;

    return <Animated.View key={seat} accessible accessibilityLabel={label} testID={`snakes-token-${seat}`}
      pointerEvents="none" style={[styles.position, { left: -TOKEN_SIZE.width / 2, top: -TOKEN_SIZE.height / 2,
        transform: pieceTransform(path, motion.progress) }]}>
      <TokenFace seat={seat} />
    </Animated.View>;
  });
}

const styles = StyleSheet.create({
  position: { position: 'absolute' },
  touch: { position: 'absolute', width: 44, height: 44, zIndex: 2 },
  hitArea: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  hidden: { opacity: 0 },
  piece: { ...TOKEN_SIZE, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1.5, borderColor: '#FFF' },
  glow: { borderWidth: 2, borderColor: '#FFF4AD', shadowColor: '#FFF1A3', shadowRadius: 7, shadowOpacity: 1,
    shadowOffset: { width: 0, height: 0 }, elevation: 5 },
});
