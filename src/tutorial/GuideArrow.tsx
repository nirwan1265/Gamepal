// The arrow round the player's feet that shows which way to walk, with the metres left.
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { dusk } from '../lounge/Dusk';

/** The feet on the screen, and the way to go: 0 is straight ahead, turning right as it grows. */
export type Arrow = { x: number; y: number; turn: number; metres: number };
export function GuideArrow({ x, y, turn, metres }: Arrow) {
  // The ground is seen from above at a slant, so the circle round the feet is flattened.
  const [dx, dy] = [96 * Math.sin(turn), -58 * Math.cos(turn)];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x + dx - 30, top: y + dy - 30, width: 60, alignItems: 'center' }}>
      <Svg width={60} height={60} viewBox="-30 -30 60 60">
        <Path
          transform={`rotate(${(Math.atan2(dx, -dy) * 180) / Math.PI})`}
          d="M0 -25L20 4H9V23H-9V4H-20Z"
          fill={dusk.gold}
          stroke={dusk.ink}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </Svg>
      <Text style={{ color: dusk.paper, backgroundColor: '#191838DD', fontWeight: '800', fontSize: 12, paddingHorizontal: 7, borderRadius: 7, overflow: 'hidden' }}>{Math.round(metres)} m</Text>
    </View>
  );
}
