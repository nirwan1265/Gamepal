import { useEffect, useRef, useState, type ReactElement } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type PointerEvent,
} from 'react-native';
import { skillNames, type Skill } from '../../games/football/skills';

const options = ['feint', 'nutmeg', 'roll'] as const;
const arrows = ['←', '↑', '→'];
const actions = Object.entries(skillNames).map(([name, label]) => ({ name, label }));

type Props = {
  face: ReactElement;
  disabled: boolean;
  size: number;
  swapped: boolean;
  perform: (move: Skill) => void;
};

export function SkillButton({ face, disabled, size, swapped, perform }: Props) {
  const finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const [choice, setChoice] = useState<Skill | 'cancel'>();
  function clear() {
    finger.current = null;
    setChoice(undefined);
  }
  useEffect(() => {
    if (disabled) clear();
    if (Platform.OS !== 'web') return;
    window.addEventListener('blur', clear);
    return () => window.removeEventListener('blur', clear);
  }, [disabled]);

  const width = Math.min(240, size * 3.35);
  const shift = (swapped ? -1 : 1) * size * 0.43;
  function pick(dx: number, dy: number): Skill | 'cancel' {
    if (Math.hypot(dx, dy) < size * 0.34) return 'stepOver';
    // Both quick directional flicks and dragging up onto a visible tile work.
    if (dy < -size * 0.85) {
      if (dx < Math.min(-size * 0.34, shift - width / 6)) return 'feint';
      if (dx > Math.max(size * 0.34, shift + width / 6)) return 'roll';
      return 'nutmeg';
    }
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'feint' : 'roll';
    return dy < 0 ? 'nutmeg' : 'cancel';
  }
  // Pick on release so the other thumb can keep steering. Measure from
  // touchdown, not from the centre of the button, even on an edge tap.
  function track(id: number, x: number, y: number, phase: 'start' | 'move' | 'end' | 'cancel') {
    if (disabled) return;
    if (phase === 'start' && !finger.current) finger.current = { id, x, y };
    const origin = finger.current;
    if (!origin || id !== origin.id) return;
    if (phase === 'cancel') return clear();
    const dx = x - origin.x,
      dy = y - origin.y;
    const next = pick(dx, dy);
    if (phase !== 'end') return setChoice(next);
    clear();
    if (next !== 'cancel') perform(next);
  }
  function pointer(e: PointerEvent, phase: 'start' | 'move' | 'end' | 'cancel') {
    const { pointerId, clientX, clientY } = e.nativeEvent;
    if (!disabled && phase === 'start')
      (e.currentTarget as unknown as HTMLElement).setPointerCapture(pointerId);
    track(pointerId, clientX, clientY, phase);
  }
  function touch(e: GestureResponderEvent, phase: 'start' | 'move' | 'end' | 'cancel') {
    for (const t of e.nativeEvent.changedTouches) track(t.identifier, t.pageX, t.pageY, phase);
  }
  const tap = () => {
    if (!disabled) perform('stepOver');
  };
  return (
    <>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel="Skills"
        accessibilityState={{ disabled }}
        accessibilityHint="Tap for stepover. Swipe left for body feint, up for nutmeg pass, right for ball roll, down to cancel."
        accessibilityActions={actions}
        onAccessibilityAction={({ nativeEvent }) => {
          const move = nativeEvent.actionName;
          if (!disabled && actions.some((a) => a.name === move)) perform(move as Skill);
        }}
        style={[styles.button, disabled && styles.disabled, choice && styles.pressed]}
        {...(Platform.OS === 'web'
          ? {
              onPointerDown: (e: PointerEvent) => pointer(e, 'start'),
              onPointerMove: (e: PointerEvent) => pointer(e, 'move'),
              onPointerUp: (e: PointerEvent) => pointer(e, 'end'),
              onPointerCancel: (e: PointerEvent) => pointer(e, 'cancel'),
              onClick: (e: GestureResponderEvent) => {
                if ('detail' in e.nativeEvent && e.nativeEvent.detail === 0) tap();
              },
            }
          : {
              onTouchStart: (e: GestureResponderEvent) => touch(e, 'start'),
              onTouchMove: (e: GestureResponderEvent) => touch(e, 'move'),
              onTouchEnd: (e: GestureResponderEvent) => touch(e, 'end'),
              onTouchCancel: (e: GestureResponderEvent) => touch(e, 'cancel'),
              onAccessibilityTap: tap,
            })}
      >
        {face}
      </View>
      {choice && (
        <View pointerEvents="none" style={[styles.tray, { width, left: (size - width) / 2 + shift }]}>
          <View style={styles.row}>
            {options.map((move, i) => (
              <View key={move} style={[styles.option, choice === move && styles.selected]}>
                <Text style={[styles.arrow, choice === move && styles.dark]}>{arrows[i]}</Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.label, choice === move && styles.dark]}
                >
                  {move === 'feint' ? 'Feint' : skillNames[move]}
                </Text>
              </View>
            ))}
          </View>
          <Text style={styles.caption}>{choice === 'cancel' ? 'Cancel' : skillNames[choice]}</Text>
        </View>
      )}
    </>
  );
}
const styles = StyleSheet.create({
  button: { ...StyleSheet.absoluteFill, ...{ touchAction: 'none' }, userSelect: 'none' },
  disabled: { opacity: 0.46 },
  pressed: { transform: [{ scale: 0.94 }] },
  tray: {
    position: 'absolute',
    bottom: '108%',
    padding: 3,
    borderRadius: 16,
    backgroundColor: '#091432ed',
    borderWidth: 1,
    borderColor: '#fff5',
  },
  row: { flexDirection: 'row' },
  option: { flex: 1, alignItems: 'center', paddingVertical: 3, borderRadius: 12 },
  selected: { backgroundColor: '#ffe365' },
  arrow: { fontSize: 19, fontWeight: '900', color: '#fff' },
  label: { fontFamily: 'Lilita', fontSize: 12, color: '#fff' },
  dark: { color: '#0c183b' },
  caption: { fontFamily: 'Lilita', fontSize: 13, color: '#ffe365', textAlign: 'center', paddingVertical: 2 },
});
