import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

const min = 70,
  max = 150;
export function RunSpeed({ value, change }: { value: number; change: (speed: number) => void }) {
  const [width, setWidth] = useState(0);
  const percent = ((value - min) / (max - min)) * 100;
  function set(speed: number) {
    const next = Math.max(min, Math.min(max, Math.round(speed / 5) * 5));
    if (next !== value) change(next);
  }
  function slide(e: GestureResponderEvent) {
    if (width > 28) set(min + ((max - min) * (e.nativeEvent.locationX - 14)) / (width - 28));
  }
  return (
    <View>
      <View style={s.row}>
        <Text style={s.label}>Your running speed · {value}%</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reset running speed"
          onPress={() => set(100)}
          style={s.button}
        >
          <Text style={s.reset}>Reset</Text>
        </Pressable>
      </View>
      <View style={s.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Run slower"
          onPress={() => set(value - 5)}
          style={s.button}
        >
          <Text style={s.label}>−</Text>
        </Pressable>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Running speed"
          accessibilityValue={{ min, max, now: value, text: value + '%' }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? 5 : -5))}
          style={[s.slider, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none' } as object)]}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={slide}
          onResponderMove={slide}
          onResponderTerminationRequest={() => false}
        >
          <View pointerEvents="none" style={s.track}>
            <View style={[s.fill, { width: (percent + '%') as `${number}%` }]} />
            <View style={[s.thumb, { left: (percent + '%') as `${number}%` }]} />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Run faster"
          onPress={() => set(value + 5)}
          style={s.button}
        >
          <Text style={s.label}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 18, color: '#241d58', fontWeight: '800', flexShrink: 1 },
  reset: { color: '#4531a2', fontWeight: '700', fontSize: 16 },
  button: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  slider: { flex: 1, height: 44, paddingHorizontal: 14, justifyContent: 'center' },
  track: { height: 9, borderRadius: 5, backgroundColor: '#dedbf5' },
  fill: { height: 9, borderRadius: 5, backgroundColor: '#5342b6' },
  thumb: {
    position: 'absolute',
    top: -9,
    marginLeft: -13.5,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#ffd450',
    borderWidth: 3,
    borderColor: '#302574',
  },
});
