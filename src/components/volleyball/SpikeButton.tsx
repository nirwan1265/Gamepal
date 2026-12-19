import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type GestureResponderEvent, type PointerEvent } from 'react-native';
import { spikeOrder, spikes, type Spike } from '../../games/volleyball/spikes';
import { SpikeIcon } from './SpikeIcon';

type Props = {
  size: number;
  spacing: number;
  pad: number;
  width: number;
  swapped: boolean;
  disabled: boolean;
  active: boolean;
  tossing: boolean;
  equipped: Spike;
  preview: (power?: Spike) => void;
  press: () => void;
  release: (cancel: boolean) => void;
  choose: (spike: Spike) => void;
};

export function SpikeButton({
  size,
  spacing,
  pad,
  width,
  swapped,
  disabled,
  active,
  tossing,
  equipped,
  preview,
  press,
  release,
  choose,
}: Props) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<Spike>();
  const touch = useRef<{ id: number; x: number; y: number; selected?: Spike } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cols = 4;
  const cell = Math.max(48, Math.min(72, Math.floor((width - 36) / cols), size + 12));
  const center = swapped ? width - pad - size / 2 : pad + 2 * spacing + size / 2;
  const left =
    Math.max(10, Math.min(width - cols * cell - 10, center - (swapped ? cols - 0.4 : 0.4) * cell)) - center;
  const top = -2 * cell - size / 2 - 12;
  function begin(id: number, x: number, y: number) {
    if (disabled || touch.current) return;
    touch.current = { id, x, y };
    press();
    if (!tossing) timer.current = setTimeout(() => setOpen(true), 160);
  }
  function move(id: number, x: number, y: number) {
    const t = touch.current;
    if (!t || t.id !== id || tossing) return;
    const col = Math.floor((x - t.x - left) / cell),
      row = Math.floor((y - t.y - top) / cell);
    const next = col >= 0 && col < cols && row >= 0 && row < 2 ? spikeOrder[row * cols + col] : undefined;
    if (next) setOpen(true);
    t.selected = next;
    preview(next);
    setHover(next);
  }
  function end(id: number, cancel = false) {
    const t = touch.current;
    if (!t || t.id !== id) return;
    clearTimeout(timer.current);
    touch.current = null;
    setOpen(false);
    setHover(undefined);
    preview(undefined);
    if (!cancel && t.selected) choose(t.selected);
    release(cancel);
  }
  useEffect(() => {
    if (disabled && touch.current) end(touch.current.id, true);
    const reset = () => {
      if (touch.current) end(touch.current.id, true);
    };
    if (Platform.OS === 'web') window.addEventListener('blur', reset);
    return () => {
      if (Platform.OS === 'web') window.removeEventListener('blur', reset);
    };
  }, [disabled]);
  useEffect(() => () => clearTimeout(timer.current), []);
  function native(e: GestureResponderEvent, phase: 'start' | 'move' | 'end' | 'cancel') {
    for (const t of e.nativeEvent.changedTouches) {
      const id = t.identifier;
      if (phase === 'start') begin(id, t.pageX - t.locationX + size / 2, t.pageY - t.locationY + size / 2);
      else if (phase === 'move') move(id, t.pageX, t.pageY);
      else end(id, phase === 'cancel');
    }
  }
  const current = hover ?? equipped;
  const tap = () => {
    if (!disabled) {
      press();
      release(false);
    }
  };
  return (
    <>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel="Spike"
        accessibilityValue={{ text: equipped }}
        accessibilityHint="Hold and drag to equip a spike"
        accessibilityActions={spikeOrder.map((name) => ({ name, label: 'Equip ' + name }))}
        onAccessibilityAction={(e) => {
          const option = spikeOrder.find((name) => name === e.nativeEvent.actionName);
          if (!disabled && option) choose(option);
        }}
        accessibilityState={{ disabled }}
        style={[
          styles.button,
          {
            borderColor: active ? 'white' : spikes[current].color,
            backgroundColor: active ? '#fff2aeeb' : '#111936b0',
            opacity: disabled ? 0.55 : 1,
          },
        ]}
        {...(Platform.OS === 'web'
          ? {
              onPointerDown: (e: PointerEvent) => {
                const target = e.currentTarget as unknown as HTMLElement;
                target.setPointerCapture(e.nativeEvent.pointerId);
                const box = target.getBoundingClientRect();
                begin(e.nativeEvent.pointerId, box.left + box.width / 2, box.top + box.height / 2);
              },
              onPointerMove: (e: PointerEvent) =>
                move(e.nativeEvent.pointerId, e.nativeEvent.clientX, e.nativeEvent.clientY),
              onPointerUp: (e: PointerEvent) => end(e.nativeEvent.pointerId),
              onPointerCancel: (e: PointerEvent) => end(e.nativeEvent.pointerId, true),
              onClick: (e: GestureResponderEvent) => {
                if ('detail' in e.nativeEvent && e.nativeEvent.detail === 0) tap();
              },
            }
          : {
              onTouchStart: (e: GestureResponderEvent) => native(e, 'start'),
              onTouchMove: (e: GestureResponderEvent) => native(e, 'move'),
              onTouchEnd: (e: GestureResponderEvent) => native(e, 'end'),
              onTouchCancel: (e: GestureResponderEvent) => native(e, 'cancel'),
              onAccessibilityTap: tap,
            })}
      >
        <View pointerEvents="none" style={[styles.face, { borderColor: spikes[current].color }]}>
          {!tossing && current !== 'Normal' && <SpikeIcon power={current} size={size * 0.42} />}
          <Text
            style={{
              fontSize: Math.min(15, size * 0.22),
              color: active ? '#352044' : 'white',
              fontWeight: '900',
            }}
          >
            Spike
          </Text>
        </View>
      </View>
      {open && (
        <View
          pointerEvents="none"
          style={[
            styles.picker,
            { left: left + size / 2 - 4, top: top + size / 2 - 4, width: cols * cell + 8 },
          ]}
        >
          {spikeOrder.map((power) => (
            <View
              key={power}
              style={[
                styles.tile,
                { width: cell, height: cell },
                current === power && { borderColor: spikes[power].color, backgroundColor: '#493279' },
              ]}
            >
              <SpikeIcon power={power} size={cell * 0.6} />
              <Text style={[styles.label, { fontSize: cell * 0.195 }]}>{power}</Text>
            </View>
          ))}
        </View>
      )}
    </>
  );
}
const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: '100%',
    borderWidth: 2,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    userSelect: 'none',
    ...{ touchAction: 'none' },
  },
  face: {
    width: '88%',
    height: '88%',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  picker: {
    position: 'absolute',
    padding: 4,
    borderRadius: 16,
    backgroundColor: '#14103af7',
    flexDirection: 'row',
    flexWrap: 'wrap',
    boxShadow: '0px 4px 16px #150c4080',
  },
  tile: {
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: 'Lilita', color: 'white' },
});
