import { useEffect, useId, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export const brass = ['#8c460f', '#ffd16d', '#ffffcb', '#eca642', '#993e0c', '#ffe488', '#c26e1f'];
export function Gradient({
  id,
  colors,
  horizontal = false,
}: {
  id: string;
  colors: string[];
  horizontal?: boolean;
}) {
  return (
    <LinearGradient id={id} x1="0%" y1="0%" x2={horizontal ? '100%' : '0%'} y2={horizontal ? '0%' : '100%'}>
      {colors.map((c, i) => (
        <Stop key={i} offset={i / (colors.length - 1)} stopColor={c} />
      ))}
    </LinearGradient>
  );
}
export function Finish({ colors, horizontal = false }: { colors: string[]; horizontal?: boolean }) {
  const id = 'fill' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Gradient id={id} colors={colors} horizontal={horizontal} />
        </Defs>
        <Rect width="100%" height="100%" fill={'url(#' + id + ')'} />
      </Svg>
    </View>
  );
}
export function useReducedMotion() {
  const [reduce, set] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (mounted) set(v);
    });
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => {
      mounted = false;
      listener.remove();
    };
  }, []);
  return reduce;
}
