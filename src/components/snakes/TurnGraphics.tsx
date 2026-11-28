import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { squareCenter, type Point } from '@/src/games/snakes/paths';
import type { Frame } from './useTurnPlayback';

export const playerColors = ['#AC2424', '#174DB4', '#166635', '#683597'];
const FACE_PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

export function Die({ face, rolling }: { face?: number; rolling: boolean }) {
  const [spin] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!rolling) {
      spin.setValue(0);
      return;
    }
    const animation = Animated.timing(spin, {
      toValue: 1,
      duration: 440,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [rolling, spin]);

  return <Animated.View accessible accessibilityLabel={rolling ? 'Dice rolling' : face ? `Dice shows ${face}` : 'Dice ready'}
    style={[styles.die, { transform: [{
      rotate: spin.interpolate({ inputRange: [0, .18, .39, .60, .8, 1], outputRange: ['0deg', '-19deg', '16deg', '-11deg', '7deg', '0deg'] }),
    }] }]}>
    {face ? FACE_PIPS[face].map(pip => <View key={pip} style={[styles.pip, {
      left: 9 + pip % 3 * 14, top: 9 + Math.floor(pip / 3) * 14,
    }]}/>) : <Text style={styles.dash}>–</Text>}
  </Animated.View>;
}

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

export function Pieces({ names, positions, finish, motion }: {
  names: string[];
  positions: number[];
  finish: number;
  motion?: Frame['motion'];
}) {
  return positions.map((square, seat) => {
    const [x, y] = squareCenter(square, finish);
    const stack = positions.flatMap((other, i) => other === square ? [i] : []);
    const slot = stack.indexOf(seat);
    const [shiftX, shiftY] = stack.length === 1 ? [0, 0] : [slot % 2 * 20 - 10, stack.length > 2 ? Math.floor(slot / 2) * 18 - 9 : 0];
    const move = motion?.moves.find(entry => entry.seat === seat);
    const transform = motion && move
      ? pieceTransform(move.path, motion.progress)
      : [{ translateX: x + shiftX }, { translateY: y + shiftY }];

    return <Animated.View key={seat} accessible accessibilityLabel={`${names[seat]} token, ${square === 0 ? 'start' : `square ${square}`}`}
      pointerEvents="none" style={[styles.piece, { backgroundColor: playerColors[seat], transform }]}>
      <Text style={styles.player}>P{seat + 1}</Text>
    </Animated.View>;
  });
}

const styles = StyleSheet.create({
  die: { width: 56, height: 56, borderRadius: 13, borderWidth: 2, borderColor: '#173B29', backgroundColor: '#FFFCED', alignItems: 'center', justifyContent: 'center' },
  pip: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#173B29' },
  dash: { fontSize: 23, fontWeight: '800', color: '#173B29' },
  piece: { position: 'absolute', left: -11, top: -11, width: 22, height: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: 1.5, borderColor: '#FFF' },
  player: { color: '#FFF', fontWeight: '900', fontSize: 9 },
});
