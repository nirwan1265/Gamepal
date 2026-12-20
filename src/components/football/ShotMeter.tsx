import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

// Keep the scale visible above the moving marker so the next peak is predictable.
export function ShotMeter({ size, swapped, percent }: { size: number; swapped: boolean; percent: number }) {
  const height = Math.round(size * 2);
  const marker = 6 + (height - 12) * (1 - percent / 100);
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Shot power"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={{
        position: 'absolute',
        left: swapped ? size - 24 : size + 6,
        top: swapped ? -height - 5 : (size - height) / 2,
      }}
    >
      <Svg width={24} height={height}>
        <Defs>
          <LinearGradient id="shotPower" x1="0%" y1="100%" x2="0%" y2="0%">
            <Stop offset="0%" stopColor="#34ff85" />
            <Stop offset="30%" stopColor="#87ff53" />
            <Stop offset="61%" stopColor="#ffda39" />
            <Stop offset="80%" stopColor="#ff8026" />
            <Stop offset="94%" stopColor="#ff2e39" />
          </LinearGradient>
        </Defs>
        <Rect
          x={3}
          y={1}
          width={18}
          height={height - 2}
          rx={9}
          fill="#0e1232"
          stroke={percent >= 90 ? '#fff49e' : '#dadfff'}
          strokeWidth={2}
        />
        <Rect x={6} y={4} width={12} height={height - 8} rx={6} fill="url(#shotPower)" />
        <Rect x={6} y={4} width={12} height={marker - 4} rx={5} fill="#0e1232" opacity={0.42} />
        <Rect
          x={1}
          y={marker - 3}
          width={22}
          height={6}
          rx={3}
          fill="white"
          stroke="#101533"
          strokeWidth={1.5}
        />
      </Svg>
    </View>
  );
}
