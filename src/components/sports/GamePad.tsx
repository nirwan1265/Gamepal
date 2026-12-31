import { type PointerEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stick } from './Stick';
export type PadProps = {
  swapped: boolean;
  w: number;
  h: number;
  paused: boolean;
  onMove: (axis: number, depth: number, sprint?: boolean) => void;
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
// On the web a clicked button keeps the focus and would swallow the next press of Space.
const letGo = (e: import('react-native').GestureResponderEvent) => (e.currentTarget as unknown as HTMLElement | null)?.blur?.();
/** A big button beside the other four that fills up and lights when it is ready. */
export type Power = { label: string; note?: string; fill: number; ready: boolean; press: () => void };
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
  leftRail,
  power,
  sprinting,
  frozen,
  fadeLeft,
  fadeRight,
}: PadProps & {
  fadeLeft?: boolean;
  fadeRight?: boolean;
  hint: string;
  actions: Button[];
  power?: Power;
  sprinting?: boolean;
  leftRail?: import('react').ReactElement;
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

  const leftPad = leftRail ? Math.max(56, pad) : pad;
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
            paddingLeft: leftPad,
            paddingRight: pad,
            bottom: Math.max(9, Math.min(36, h * 0.028)),
            flexDirection: swapped ? 'row-reverse' : 'row',
          },
        ]}
      >
        {leftRail && (
          <View style={{ position: 'absolute', left: 4, bottom: Math.max(0, h * 0.4 - 66) }}>{leftRail}</View>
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
                  {actions[i].control(size, spacing, swapped ? pad : leftPad)}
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
                        else letGo(e);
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
          {power && <PowerButton power={power} size={size} spacing={spacing} side={swapped ? -1 : 1} disabled={paused} />}
        </View>
        <View pointerEvents="box-none" style={{ opacity: (swapped ? fadeLeft : fadeRight) ? 0.58 : 1 }}>
          <Stick
            sprinting={sprinting}
            size={Math.round(diameter * 0.87)}
            onMove={onMove}
            disabled={paused || frozen}
          />
        </View>
      </View>
    </>
  );
}

/** Up and inward from the four buttons, under the same thumb. `side` is 1 when they are on the left. */
function PowerButton({ power, size, spacing, side, disabled }: { power: Power; size: number; spacing: number; side: 1 | -1; disabled: boolean }) {
  const { label, note, fill, ready, press } = power;
  const big = Math.round(size * 1.24);
  const hit = () => {
    if (!disabled && ready) press();
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={note ? label + ' · ' + note : label}
      accessibilityValue={{ min: 0, max: 100, now: Math.floor(fill * 100) }}
      accessibilityState={{ disabled: disabled || !ready }}
      {...(Platform.OS === 'web'
        ? {
            onPointerDown: hit,
            onPress: (e: import('react-native').GestureResponderEvent) => {
              if ('detail' in e.nativeEvent && e.nativeEvent.detail === 0) hit();
              else letGo(e);
            },
          }
        : { onTouchStart: hit, onAccessibilityTap: hit })}
      style={[
        styles.button,
        {
          width: big,
          height: big,
          left: spacing + size / 2 + side * spacing * 1.42 - big / 2,
          top: spacing + size / 2 - spacing * 1.66 - big / 2,
          overflow: 'hidden',
          borderWidth: 2.5,
          borderColor: ready ? '#fff6c4' : '#ffca5988',
          backgroundColor: ready ? '#ffca59' : '#1119368f',
          boxShadow: ready ? '0px 0px 18px #ffb02e' : '0px 2px 5px #15113444',
          opacity: disabled ? 0.59 : 1,
        },
      ]}
    >
      {!ready && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${fill * 100}%`, backgroundColor: '#ffca5966' }}
        />
      )}
      <View pointerEvents="none" style={{ paddingHorizontal: 5, alignItems: 'center' }}>
        <Text numberOfLines={1} style={[styles.caption, { fontSize: Math.min(12, big * 0.17), color: ready ? '#352044' : '#fff' }]}>
          {label}
        </Text>
        {!!note && (
          <Text
            numberOfLines={3}
            adjustsFontSizeToFit
            style={[styles.caption, { fontSize: Math.min(11, big * 0.155), lineHeight: Math.min(13, big * 0.18), color: ready ? '#352044' : '#fff' }]}
          >
            {note}
          </Text>
        )}
      </View>
    </Pressable>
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
