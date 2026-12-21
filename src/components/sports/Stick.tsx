import { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  View,
  type PointerEvent,
  type GestureResponderEvent,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { stickPosition, twoSpeedStick } from '../../games/stick';

type Props = {
  size: number;
  sprinting?: boolean;
  onMove: (axis: number, depth: number, sprint?: boolean) => void;
  disabled: boolean;
};

export function Stick({ size, onMove, disabled, sprinting }: Props) {
  const fast = useRef(false);
  const pointer = useRef<number | null>(null);
  const offset = useRef(new Animated.ValueXY()).current;
  const fade = useRef(new Animated.Value(1)).current;
  const pulse = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const radius = size / 2;
  const travel = radius * 0.62;
  const reset = useCallback(() => {
    clearTimeout(pulse.current);
    pointer.current = null;
    fast.current = false;
    onMove(0, 0);
    Animated.parallel([
      Animated.timing(offset, { toValue: { x: 0, y: 0 }, duration: 100, useNativeDriver: false }),
      Animated.timing(fade, { toValue: 1, duration: 170, useNativeDriver: false }),
    ]).start();
  }, [offset, fade, onMove]);
  useEffect(() => {
    if (disabled) reset();
    if (Platform.OS === 'web') window.addEventListener('blur', reset);
    return () => {
      if (Platform.OS === 'web') window.removeEventListener('blur', reset);
      clearTimeout(pulse.current);
      pointer.current = null;
      onMove(0, 0);
      offset.setValue({ x: 0, y: 0 });
      fade.setValue(1);
    };
  }, [reset, size, disabled, fade, offset, onMove]);

  function drag(id: number, x: number, y: number, begin: boolean) {
    if (disabled) return;
    if (begin && pointer.current === null) {
      clearTimeout(pulse.current);
      pointer.current = id;
      fast.current = false;
      Animated.timing(fade, { toValue: 0.34, duration: 110, useNativeDriver: false }).start();
    }
    if (id !== pointer.current) return;
    const pos = stickPosition(x - radius, y - radius, travel);
    offset.setValue({ x: pos.x, y: pos.y });
    if (sprinting === undefined) onMove(pos.axis, pos.depth);
    else {
      const pace = twoSpeedStick(pos.x, pos.y, travel, fast.current);
      fast.current = pace.sprint;
      onMove(pace.axis, pace.depth, pace.sprint);
    }
  }
  function webDrag(e: PointerEvent, begin = false) {
    const target = e.currentTarget as unknown as HTMLElement;
    const { pointerId, clientX, clientY } = e.nativeEvent;
    if (begin && !disabled) target.setPointerCapture(pointerId);
    const box = target.getBoundingClientRect();
    drag(pointerId, clientX - box.left, clientY - box.top, begin);
  }
  function webRelease(e: PointerEvent) {
    if (pointer.current === e.nativeEvent.pointerId) reset();
  }
  function nativeTouch(e: GestureResponderEvent, phase: 'start' | 'move' | 'end') {
    for (const t of e.nativeEvent.changedTouches) {
      if (phase === 'end') {
        if (pointer.current === t.identifier) reset();
      } else drag(t.identifier, t.locationX, t.locationY, phase === 'start');
    }
  }
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Movement stick"
      aria-valuetext={sprinting === undefined ? undefined : sprinting ? 'Sprint' : 'Jog'}
      accessibilityHint={
        sprinting === undefined
          ? 'Drag in any direction to aim or move'
          : 'Drag a little to jog, or to the edge to sprint'
      }
      accessibilityState={{ disabled }}
      accessibilityActions={[
        { name: 'increment', label: 'Move right' },
        { name: 'decrement', label: 'Move left' },
      ]}
      onAccessibilityAction={(e) => {
        if (disabled) return;
        const right = e.nativeEvent.actionName === 'increment';
        drag(-1, right ? size : 0, radius, true);
        clearTimeout(pulse.current);
        pulse.current = setTimeout(reset, 155);
      }}
      style={[styles.zone, { width: size, height: size }]}
      {...(Platform.OS === 'web'
        ? {
            onPointerDown: (e: PointerEvent) => webDrag(e, true),
            onPointerMove: (e: PointerEvent) => webDrag(e),
            onPointerUp: webRelease,
            onPointerCancel: webRelease,
          }
        : {
            onTouchStart: (e: GestureResponderEvent) => nativeTouch(e, 'start'),
            onTouchMove: (e: GestureResponderEvent) => nativeTouch(e, 'move'),
            onTouchEnd: (e: GestureResponderEvent) => nativeTouch(e, 'end'),
            onTouchCancel: reset,
          })}
    >
      <Animated.View pointerEvents="none" style={[styles.base, { opacity: fade }]}>
        <View style={styles.track} />
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Path
            d="M16 44L10 50L16 56M84 44L90 50L84 56"
            stroke="#fff"
            strokeOpacity=".86"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={3}
          />
          <Path
            d="M44 16L50 10L56 16M44 84L50 90L56 84"
            fill="none"
            stroke="#ffffff90"
            strokeLinecap="round"
            strokeWidth={2}
          />
        </Svg>
      </Animated.View>
      {sprinting !== undefined && (
        <View pointerEvents="none" style={[styles.band, sprinting && styles.fast]}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100">
            <Path
              d="M25 50 A25 25 0 1 0 75 50 A25 25 0 1 0 25 50"
              strokeDasharray="3 3"
              stroke={sprinting ? '#ffe66b' : '#ffffff96'}
              strokeWidth={1.3}
              fill="none"
            />
          </Svg>
        </View>
      )}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            width: size * 0.415,
            height: size * 0.415,
            transform: offset.getTranslateTransform(),
            opacity: fade.interpolate({ inputRange: [0, 1], outputRange: [0.48, 0.95] }),
          },
        ]}
      >
        <View style={styles.cap} />
        {sprinting && (
          <Svg width="58%" height="58%" viewBox="0 0 28 28" style={{ position: 'absolute' }}>
            <Path
              d="M6 6L14 14L6 22M15 6L23 14L15 22"
              stroke="#18203a"
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
            />
          </Svg>
        )}
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  zone: { alignItems: 'center', justifyContent: 'center', ...{ touchAction: 'none' } },
  base: {
    ...StyleSheet.absoluteFill,
    borderRadius: 999,
    backgroundColor: '#11244252',
    borderWidth: 2,
    borderColor: '#ffffffaf',
    boxShadow: '0px 2px 6px #13123844',
  },
  band: { ...StyleSheet.absoluteFill, borderRadius: 999, borderWidth: 2, borderColor: 'transparent' },
  fast: { borderColor: '#ffe25d', boxShadow: '0px 0px 9px #ffdf4880' },
  track: {
    position: 'absolute',
    width: '76%',
    height: '76%',
    left: '12%',
    top: '12%',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ffffff52',
  },
  thumb: {
    borderRadius: 999,
    backgroundColor: '#ecfaff9c',
    borderWidth: 2,
    borderColor: '#ffffffef',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 3px 7px #07184266',
  },
  cap: {
    width: '80%',
    height: '80%',
    borderRadius: 999,
    borderColor: '#ffffff80',
    borderWidth: 1,
    backgroundColor: '#fff3',
  },
});
