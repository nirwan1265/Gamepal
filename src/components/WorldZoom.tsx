import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { target } from '../tutorial/targets';
import type { RefObject } from 'react';

export function WorldZoom({
  zoom,
  reset,
  onZoom,
}: {
  zoom: RefObject<number>;
  reset: () => void;
  onZoom?: () => void;
}) {
  const { height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const compact = height - inset.top - inset.bottom < 480;
  return (
    <View
      ref={target('zoom')}
      collapsable={false}
      style={{
        position: 'absolute',
        left: inset.left + 12,
        top: height / 2 - (compact ? 22 : 70),
        flexDirection: compact ? 'row' : 'column',
        gap: 4,
      }}
    >
      {['Zoom in', 'Zoom out', 'Reset camera'].map((label, i) => (
        <Pressable
          key={label}
          accessibilityLabel={label}
          accessibilityRole="button"
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? '#443774' : '#191838df',
            borderColor: '#ffdc8b',
            borderWidth: 1,
            borderRadius: 14,
          })}
          onPress={() => {
            if (i === 2) {
              zoom.current = 1;
              reset();
            } else {
              onZoom?.();
              zoom.current = Math.max(0.55, Math.min(1.9, zoom.current * (i ? 1.25 : 0.8)));
            }
          }}
        >
          <Text style={{ color: '#fff8df', fontSize: 24, fontWeight: 'bold' }}>{['+', '−', '◎'][i]}</Text>
        </Pressable>
      ))}
    </View>
  );
}
