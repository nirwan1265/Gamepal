import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
  type PointerEvent,
  type GestureResponderEvent,
} from 'react-native';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop, Path } from 'react-native-svg';
import { brass, Finish, Gradient } from './Finish';
import { ui } from './controls';

export function Lever({ disabled, onSpin, reduce }: { disabled: boolean; onSpin: () => void; reduce: boolean }) {
  const drag = useRef<{ id: number; start: number } | null>(null);
  const offset = useRef(new Animated.Value(0)).current;
  const [length, measure] = useState(0);
  const [ready, arm] = useState(false);
  const travel = Math.max(1, length * 0.61);
  function begin(id: number, y: number) {
    if (disabled || drag.current) return;
    drag.current = { id, start: y };
    offset.stopAnimation();
  }
  function pull(id: number, y: number) {
    if (!drag.current || id !== drag.current.id) return;
    const delta = Math.min(travel, Math.max(0, y - drag.current.start));
    offset.setValue(delta);
    arm(delta >= travel * 0.55);
  }
  function release(id: number, y: number, cancel = false) {
    if (!drag.current || id !== drag.current.id) return;
    const spin = !disabled && !cancel && y - drag.current.start >= travel * 0.55;
    drag.current = null;
    arm(false);
    if (reduce) offset.setValue(0);
    else Animated.spring(offset, { toValue: 0, speed: 19, bounciness: 7, useNativeDriver: false }).start();
    if (spin) onSpin();
  }
  useEffect(() => {
    const reset = () => {
      drag.current = null;
      offset.setValue(0);
      arm(false);
    };
    if (drag.current) reset();
    if (Platform.OS === 'web') window.addEventListener('blur', reset);
    return () => {
      if (Platform.OS === 'web') window.removeEventListener('blur', reset);
    };
  }, [length, disabled, offset]);
  function touch(e: GestureResponderEvent, fn: typeof begin) {
    for (const t of e.nativeEvent.changedTouches) fn(t.identifier, t.pageY);
  }
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        ...(Platform.OS === 'web' ? { touchAction: 'none' } : {}),
      }}
      onLayout={(e) => measure(e.nativeEvent.layout.height)}
      accessible
      accessibilityRole="button"
      accessibilityLabel="Pull handle"
      accessibilityHint="Drag down and release to spin"
      accessibilityState={{ disabled }}
      onAccessibilityTap={() => {
        if (!disabled) onSpin();
      }}
      {...(Platform.OS === 'web'
        ? {
            onPointerDown: (e: PointerEvent) => {
              (e.currentTarget as unknown as HTMLElement).setPointerCapture(e.nativeEvent.pointerId);
              begin(e.nativeEvent.pointerId, e.nativeEvent.clientY);
            },
            onPointerMove: (e: PointerEvent) => pull(e.nativeEvent.pointerId, e.nativeEvent.clientY),
            onPointerUp: (e: PointerEvent) => release(e.nativeEvent.pointerId, e.nativeEvent.clientY),
            onPointerCancel: (e: PointerEvent) => release(e.nativeEvent.pointerId, 0, true),
          }
        : {
            onTouchStart: (e: GestureResponderEvent) => touch(e, begin),
            onTouchMove: (e: GestureResponderEvent) => touch(e, pull),
            onTouchEnd: (e: GestureResponderEvent) => touch(e, release),
            onTouchCancel: () => release(drag.current?.id ?? -1, 0, true),
          })}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center' }]}>
        <View
          style={{ width: '48%', height: '92%', borderRadius: 100, overflow: 'hidden', padding: 4, marginTop: 4 }}
        >
          <Finish colors={brass} horizontal />
          <View
            style={{
              flex: 1,
              borderRadius: 90,
              backgroundColor: '#100817',
              borderColor: '#502444',
              borderWidth: 3,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: '46%',
                height: '92%',
                borderRadius: 100,
                backgroundColor: '#030205',
                borderColor: '#82483f',
                borderWidth: 1,
              }}
            />
          </View>
        </View>
        <Animated.View
          style={{
            position: 'absolute',
            top: offset,
            left: 0,
            right: 0,
            height: Math.max(44, length * 0.285),
            alignItems: 'center',
          }}
        >
          <Svg width="100%" height="100%" viewBox="0 0 100 110">
            <Defs>
              <Gradient id="knob" colors={brass} horizontal />
              <RadialGradient id="red" cx="35%" cy="26%" rx="76%" ry="76%">
                {['#fff4e5', '#ff6360', '#fa1128', '#c50726', '#660322', '#ff4125'].map((c, i) => (
                  <Stop key={c} offset={[0, 0.15, 0.38, 0.66, 0.91, 1][i]} stopColor={c} />
                ))}
              </RadialGradient>
            </Defs>
            <Ellipse cx={50} cy={75} rx={33} ry={32} fill="#09040b" />
            <Circle cx={50} cy={62} r={35} fill="url(#knob)" />
            <Circle cx={50} cy={47} r={43} stroke="#ffcc72" strokeWidth={2} fill="url(#red)" />
            <Path d="M18 30Q34 5 62 15Q38 14 25 32Z" fill="white" opacity=".8" />
          </Svg>
        </Animated.View>
        {!ready && !disabled && (
          <View style={{ position: 'absolute', top: '39%', width: '30%', height: '22%' }}>
            <Svg viewBox="0 0 32 58" width="100%" height="100%">
              {[0, 16, 32].map((y) => (
                <Path
                  key={y}
                  transform={'translate(0 ' + y + ')'}
                  d="M1 2L16 13L31 2V10L16 22L1 10Z"
                  fill="#ffdc79"
                />
              ))}
            </Svg>
          </View>
        )}
        <Text
          style={[
            ui.text,
            {
              position: 'absolute',
              bottom: -4,
              fontSize: length > 300 ? 14 : 10,
              letterSpacing: 1,
              color: '#ffe398',
            },
          ]}
        >
          {ready ? 'LET GO' : disabled ? '' : 'PULL'}
        </Text>
      </View>
    </View>
  );
}
