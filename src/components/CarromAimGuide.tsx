import { StyleSheet, View } from 'react-native';
import { aimPreview } from '@/src/games/carrom/aim';
import { radius, type Disc } from '@/src/games/carrom/engine';
import type { Point } from '@/src/games/carrom/controls';
import { CarromBoardLine } from './CarromBoardLine';

export function CarromAimGuide({ discs, origin, angle, blocked }: {
  discs: Disc[];
  origin: Point;
  angle: number;
  blocked: boolean;
}) {
  const { end, target, direction } = aimPreview(discs, origin, angle);
  const gap = Math.min(24, Math.hypot(end[0] - origin[0], end[1] - origin[1]));
  const start: Point = [origin[0] + Math.cos(angle) * gap, origin[1] + Math.sin(angle) * gap];
  const color = blocked ? '#FF9E8C' : '#FFFDF6';
  const outline = '#3D2A21B8';
  const arrow = target && direction && !blocked ? directionArrow(target, direction) : [];
  const label = blocked ? 'Protected piece. Aim at a cushion or another piece first.'
    : target ? `Initial direction preview for ${target.kind} piece.`
    : 'Aim reaches the cushion before a piece.';

  return <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityLabel={label}>
    <View style={StyleSheet.absoluteFill} testID="carrom-aim-line">
      <CarromBoardLine from={start} to={end} color={outline} thickness={3.5} />
      <CarromBoardLine from={start} to={end} color={color} thickness={1.75} />
    </View>
    {target && <View style={[styles.contact, { left: `${(end[0] - 24) / 10}%`, top: `${(end[1] - 24) / 10}%` }]}
      testID="carrom-aim-contact">
      <View style={[styles.contactRim, { borderColor: color }]} />
    </View>}
    {arrow.length > 0 && <View style={StyleSheet.absoluteFill} testID="carrom-goti-direction">
      {arrow.map(([from, to], i) => <CarromBoardLine key={`outline-${i}`} from={from} to={to} color={outline} thickness={3} />)}
      {arrow.map(([from, to], i) => <CarromBoardLine key={i} from={from} to={to} color={color} thickness={1.4} />)}
    </View>}
  </View>;
}

function directionArrow(target: Disc, [dx, dy]: Point): [Point, Point][] {
  const point = (along: number, across = 0): Point => [
    target.x + dx * along - dy * across,
    target.y + dy * along + dx * across,
  ];
  const length = radius(target) + 44;
  const tip = point(length);
  return [[point(0), tip], [point(length - 13, 8), tip], [point(length - 13, -8), tip]];
}

const styles = StyleSheet.create({
  contact: { position: 'absolute', width: '4.8%', height: '4.8%', borderRadius: 999, borderWidth: 1, borderColor: '#3D2A21B8' },
  contactRim: { ...StyleSheet.absoluteFill, borderRadius: 999, borderWidth: 1, backgroundColor: '#FFFDF622' },
});
