import { View } from 'react-native';
import type { Point } from '@/src/games/carrom/controls';

export function CarromBoardLine({ from, to, color, thickness = 1.5 }: {
  from: Point;
  to: Point;
  color: string;
  thickness?: number;
}) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);

  return <View style={{
    position: 'absolute',
    left: `${(from[0] + to[0] - length) / 20}%`,
    top: `${(from[1] + to[1]) / 20}%`,
    marginTop: -thickness / 2,
    width: `${length / 10}%`,
    height: thickness,
    backgroundColor: color,
    borderRadius: thickness / 2,
    transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
  }}/>;
}
