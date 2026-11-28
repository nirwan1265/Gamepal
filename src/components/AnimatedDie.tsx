import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';

export const DICE_BEATS = [65, 70, 85, 100, 120];
const ROLL_DURATION = DICE_BEATS.reduce((total, beat) => total + beat, 0);
const FACE_PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

export function AnimatedDie({ face, rolling }: { face?: number; rolling: boolean }) {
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
    style={[styles.die, { transform: [{
      rotate: spin.interpolate({ inputRange: [0, .18, .39, .60, .8, 1], outputRange: ['0deg', '-19deg', '16deg', '-11deg', '7deg', '0deg'] }),
    }] }]}>
    {face ? FACE_PIPS[face].map(pip => <View key={pip} style={[styles.pip, {
      left: 9 + pip % 3 * 14, top: 9 + Math.floor(pip / 3) * 14,
    }]}/>) : <Text style={styles.dash}>–</Text>}
  </Animated.View>;
}

const styles = StyleSheet.create({
  die: { width: 56, height: 56, borderRadius: 13, borderWidth: 2, borderColor: '#173B29', backgroundColor: '#FFFCED', alignItems: 'center', justifyContent: 'center' },
  pip: { position: 'absolute', width: 7, height: 7, borderRadius: 4, backgroundColor: '#173B29' },
  dash: { fontSize: 23, fontWeight: '800', color: '#173B29' },
});
