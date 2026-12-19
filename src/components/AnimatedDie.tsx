import { Face } from './dice/Die';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text } from 'react-native';

export const DICE_BEATS = [65, 70, 85, 100, 120];
const ROLL_DURATION = DICE_BEATS.reduce((total, beat) => total + beat, 0);
export function AnimatedDie({ face, rolling, size = 56 }: { face?: number; rolling: boolean; size?: number }) {
  const [spin] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!rolling) {
      spin.setValue(0);
      return;
    }
    const animation = Animated.timing(spin, {
      toValue: 1,
      duration: ROLL_DURATION,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [rolling, spin]);

  return <Animated.View accessible accessibilityLabel={rolling ? 'Dice rolling' : face ? `Dice shows ${face}` : 'Dice ready'}
    style={[styles.die, {width: size, height: size}, !!face && styles.rolled, { transform: [{
      rotate: spin.interpolate({ inputRange: [0, .18, .39, .60, .8, 1], outputRange: ['0deg', '-19deg', '16deg', '-11deg', '7deg', '0deg'] }),
    }] }]}>
    {face ? <Face value={face} size={size} /> : <Text style={styles.dash}>–</Text>}
  </Animated.View>;
}

const styles = StyleSheet.create({
  die: { width: 56, height: 56, borderRadius: 13, borderWidth: 2, borderColor: '#173B29', backgroundColor: '#FFFCED', alignItems: 'center', justifyContent: 'center' },
  rolled: { borderWidth: 0, backgroundColor: 'transparent' },
  dash: { fontSize: 23, fontWeight: '800', color: '#173B29' },
});
