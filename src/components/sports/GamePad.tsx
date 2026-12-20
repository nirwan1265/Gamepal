import { type PointerEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stick } from './Stick';
export type PadProps = {
  swapped: boolean;
  w: number;
  h: number;
  paused: boolean;
  onMove: (axis: number, depth: number) => void;
};
type Button = {
  label: string;
  face?: import('react').ReactElement;
  value?: string;
  control?: (size: number, spacing: number, pad: number) => import('react').ReactNode;
  highlight?: boolean;
  disabled?: boolean;
  press: () => void;
  release?: (cancel: boolean) => void;
};
const buttons = [
  { dx: 0, dy: -1, color: '#ffe063' },
  { dx: -1, dy: 0, color: '#8adcff' },
  { dx: 1, dy: 0, color: '#ff958f' },
  { dx: 0, dy: 1, color: '#78ffc5' },
];
export function GamePad({
  swapped,
  w,
  h,
  onMove,
  paused,
  hint,
  actions,
  besideActions,
  frozen,
  fadeLeft,
  fadeRight,
}: PadProps & {
  fadeLeft?: boolean;
  fadeRight?: boolean;
  hint: string;
  actions: Button[];
  besideActions?: import('react').ReactElement;
  frozen: boolean;
}) {
  const size = Math.max(
    44,
    Math.min(74, Math.round(h * (actions[0].face ? 0.145 : 0.121)), Math.floor(w * 0.155)),
  );
  const spacing = Math.round(size * 0.81);
  const diameter = size + 2 * spacing;
  const pad = Math.max(10, Math.min(46, w * 0.028));
  const compact = w < diameter * 2 + pad * 2 + 165;

  // Leave room for the shot meter and three 44pt tactics targets.
  const space = w - 2 * (diameter + pad) - 44;
  const stack = space < 3 * 44 + 8;
  const inset = stack ? pad + (swapped ? 32 : 0) : pad + diameter + (swapped ? 8 : 36);
  return (
    <>
      {hint !== '' && (
        <View
          pointerEvents="none"
          style={[
            styles.hints,
            {
              bottom: compact ? diameter + 24 : Math.max(12, h * 0.04),
              maxWidth: compact ? w * 0.94 : w - 2 * (diameter + pad + 6),
            },
          ]}
        >
          <Text style={[styles.tip, { fontSize: w < 720 ? 14 : 17 }]}>{hint}</Text>
        </View>
      )}
      <View
        pointerEvents="box-none"
        style={[
          styles.overlay,
          {
            paddingHorizontal: pad,
            bottom: Math.max(9, Math.min(36, h * 0.028)),
            flexDirection: swapped ? 'row-reverse' : 'row',
          },
        ]}
      >
        {besideActions && (
          <View
            style={{
              position: 'absolute',
              bottom: stack ? diameter + 8 : 0,
              width: stack ? 200 : Math.min(200, space),
              [swapped ? 'right' : 'left']: inset,
            }}
          >
            {besideActions}
          </View>
        )}
        <View
          pointerEvents="box-none"
          style={{ width: diameter, height: diameter, opacity: (swapped ? fadeRight : fadeLeft) ? 0.53 : 1 }}
        >
          {buttons.map(({ dx, dy, color }, i) => {
            if (actions[i].control)
              return (
                <View
                  key={i}
                  pointerEvents="box-none"
                  style={{
                    position: 'absolute',
                    left: spacing * (1 + dx),
                    top: spacing * (1 + dy),
                    width: size,
                    height: size,
                  }}
                >
                  {actions[i].control(size, spacing, pad)}
                </View>
              );
            const { label, face, value, highlight: active, press, release } = actions[i];
            const disabled = paused || actions[i].disabled;
            const hit = () => {
              if (!disabled) press();
            };
            const tap = () => {
              hit();
              release?.(false);
            };
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityValue={value ? { text: value } : undefined}
                disabled={disabled}
                {...(Platform.OS === 'web'
                  ? {
                      onPointerDown: (e: PointerEvent) => {
                        (e.currentTarget as unknown as HTMLElement).setPointerCapture(
                          e.nativeEvent.pointerId,
                        );
                        hit();
                      },
                      onPointerUp: () => release?.(false),
                      onPointerCancel: () => release?.(true),
                      onPress: (e: import('react-native').GestureResponderEvent) => {
                        if ('detail' in e.nativeEvent && e.nativeEvent.detail === 0) tap();
                      },
                    }
                  : {
                      onTouchStart: hit,
                      onTouchEnd: () => release?.(false),
                      onTouchCancel: () => release?.(true),
                      onAccessibilityTap: tap,
                    })}
                style={({ pressed }) => [
                  styles.button,
                  {
                    width: size,
                    height: size,
                    left: spacing * (1 + dx),
                    top: spacing * (1 + dy),
                    borderColor: active ? '#fff' : color,
                    opacity: disabled ? 0.59 : 1,
                    backgroundColor: active ? '#fff2aeeb' : pressed ? '#10193ac9' : '#1119368f',
                    transform: [{ scale: pressed ? 0.91 : 1 }],
                    boxShadow: active ? '0px 0px 13px #fff058' : '0px 2px 5px #15113444',
                  },
                  face && { borderWidth: 0, backgroundColor: 'transparent', boxShadow: 'none' },
                ]}
              >
                {face ?? (
                  <View
                    pointerEvents="none"
                    style={[styles.face, { borderColor: active ? '#66371688' : color + 'a0' }]}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={[
                        styles.caption,
                        {
                          fontSize: Math.min(
                            15,
                            size * (label.length === 6 ? 0.185 : label === 'Smash' ? 0.208 : 0.232),
                          ),
                          color: active ? '#352044' : '#fff',
                        },
                      ]}
                    >
                      {label === 'Jump serve' ? 'Jump' : label}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
        <View pointerEvents="box-none" style={{ opacity: (swapped ? fadeLeft : fadeRight) ? 0.58 : 1 }}>
          <Stick size={Math.round(diameter * 0.87)} onMove={onMove} disabled={paused || frozen} />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'space-between' },
  button: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    userSelect: 'none',
    ...{ touchAction: 'none' },
  },
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 99,
    borderWidth: 1,
    width: '88%',
    height: '88%',
  },
  caption: { fontWeight: '800', textAlign: 'center' },
  hints: {
    alignSelf: 'center',
    position: 'absolute',
    backgroundColor: '#101b38ad',
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  tip: { fontFamily: 'Lilita', color: '#fff', textAlign: 'center' },
});
