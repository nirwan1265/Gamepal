import { StyleSheet, View } from 'react-native';
import { aimPreview } from '@/src/games/carrom/aim';
import type { Disc } from '@/src/games/carrom/engine';
import type { Point } from '@/src/games/carrom/controls';
import { CarromBoardLine } from './CarromBoardLine';

export function CarromAimGuide({ discs, origin, angle, blocked }: {
  discs: Disc[];
  origin: Point;
  angle: number;
  blocked: boolean;
}) {
  const { end, target, direction } = aimPreview(discs, origin, angle);
  const distance = Math.hypot(end[0] - origin[0], end[1] - origin[1]);
  const dotCount = Math.max(0, Math.floor((distance - 30) / 16) + 1);
  const color = blocked ? '#A52828' : '#12504C';
  const arrow = target && direction && !blocked ? directionArrow(target, direction) : [];
  const label = blocked ? 'Protected piece. Aim at a cushion or another piece first.'
    : target ? `Initial direction preview for ${target.kind} piece.`
    : 'Aim reaches the cushion before a piece.';

  return <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityLabel={label}>
    {Array.from({ length: dotCount }, (_, i) => {
      const step = 30 + i * 16;
      return <View key={i} style={[styles.dot, {
        left: `${(origin[0] + Math.cos(angle) * step) / 10}%`,
        top: `${(origin[1] + Math.sin(angle) * step) / 10}%`,
        backgroundColor: color,
      }]}/>;
    })}
    {arrow.map(([from, to], i) => <CarromBoardLine key={`outline-${i}`} from={from} to={to} color="#FFF8E9" thickness={4}/>)}
    {arrow.map(([from, to], i) => <CarromBoardLine key={i} from={from} to={to} color={color} thickness={2}/>)}
  </View>;
}

function directionArrow(target: Disc, [dx, dy]: Point): [Point, Point][] {
  // Anchor the shaft just outside the struck piece. All lengths are in board units.
  const point = (along: number, across = 0): Point => [
    target.x + dx * along - dy * across,
    target.y + dy * along + dx * across,
  ];
  const tip = point(66);
  return [[point(23), tip], [point(49, 13), tip], [point(49, -13), tip]];
}

const styles = StyleSheet.create({
  dot: { position: 'absolute', width: 3, height: 3, marginLeft: -1.5, marginTop: -1.5, borderRadius: 2 },
});
